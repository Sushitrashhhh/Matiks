import {
  GAME_DURATION_MS,
  QUESTIONS_PER_GAME,
  WRONG_ANSWER_COOLDOWN_MS,
  type ClientMessage,
  type GameEndReason,
  type GameResult,
  type OnlineUser,
  type ServerMessage,
} from "@repo/common";
import type {
  FinishedGame,
  PendingGame,
  Player,
  Question,
  RatingUpdate,
  RunningGame,
} from "./types";
import { generateQuestions, toPublicQuestion } from "./utils";

export type GameManagerOptions = {
  /** Deliver a message to one connected user. */
  send: (userId: string, message: ServerMessage) => void;
  /** Persist a finished game and return the new ratings (or null on failure). */
  persist?: (game: FinishedGame) => Promise<RatingUpdate | null>;
  generate?: () => Question[];
  now?: () => number;
  gameDurationMs?: number;
  /** How long a disconnected player has to come back before forfeiting. */
  reconnectGraceMs?: number;
  log?: (...args: unknown[]) => void;
};

/**
 * Transport-agnostic game state machine: presence, matchmaking, direct
 * challenges, answer validation, timeouts, forfeits and results.
 */
export class GameManager {
  private readonly players = new Map<string, Player>();
  private readonly pending = new Map<string, PendingGame>();
  private readonly running = new Map<string, RunningGame>();
  /** userId -> gameId of the running game they are in. */
  private readonly userGame = new Map<string, string>();
  /** userId -> forfeit timer while they are disconnected mid-game. */
  private readonly disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();

  private readonly send: GameManagerOptions["send"];
  private readonly persist: NonNullable<GameManagerOptions["persist"]>;
  private readonly generate: () => Question[];
  private readonly now: () => number;
  private readonly gameDurationMs: number;
  private readonly reconnectGraceMs: number;
  private readonly log: (...args: unknown[]) => void;

  constructor(options: GameManagerOptions) {
    this.send = options.send;
    this.persist = options.persist ?? (async () => null);
    this.generate = options.generate ?? (() => generateQuestions(QUESTIONS_PER_GAME));
    this.now = options.now ?? Date.now;
    this.gameDurationMs = options.gameDurationMs ?? GAME_DURATION_MS;
    this.reconnectGraceMs = options.reconnectGraceMs ?? 10_000;
    this.log = options.log ?? console.log;
  }

  // -------------------------------------------------------------------------
  // Presence
  // -------------------------------------------------------------------------

  addPlayer(player: Player) {
    this.players.set(player.id, player);

    const timer = this.disconnectTimers.get(player.id);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(player.id);
    }

    const gameId = this.userGame.get(player.id);
    const game = gameId ? this.running.get(gameId) : undefined;
    if (game) this.resync(game, player.id);

    this.broadcastOnlineUsers();
    // Let the newcomer see open quick-match requests from others.
    for (const pendingGame of this.pending.values()) {
      if (!pendingGame.targetUserId && pendingGame.adminId !== player.id) {
        this.notifyRequest(pendingGame, player.id);
      }
    }
  }

  removePlayer(userId: string) {
    if (!this.players.delete(userId)) return;
    this.cancelPendingFor(userId);

    const gameId = this.userGame.get(userId);
    const game = gameId ? this.running.get(gameId) : undefined;
    if (game) {
      // Give them a moment to reconnect (e.g. page refresh) before forfeiting.
      this.disconnectTimers.set(
        userId,
        setTimeout(() => {
          this.disconnectTimers.delete(userId);
          if (this.players.has(userId) || game.ended) return;
          const opponent = game.members.find((m) => m.id !== userId);
          void this.endGame(game, "FORFEIT", opponent?.id ?? null);
        }, this.reconnectGraceMs),
      );
    }
    this.broadcastOnlineUsers();
  }

  /** Re-send the full game state to a player who reconnected mid-game. */
  private resync(game: RunningGame, userId: string) {
    const opponent = game.members.find((m) => m.id !== userId)!;
    const index = game.progress.get(userId) ?? 0;
    this.send(userId, {
      type: "GAME_START",
      payload: {
        gameId: game.id,
        opponent: { id: opponent.id, name: opponent.name },
        totalQuestions: game.questions.length,
        endsAt: game.endsAt,
      },
    });
    this.send(userId, {
      type: "OPPONENT_PROGRESS",
      payload: { gameId: game.id, opponentSolved: game.progress.get(opponent.id) ?? 0 },
    });
    const question = game.questions[index];
    if (question) {
      this.send(userId, {
        type: "QUESTION",
        payload: { gameId: game.id, index, question: toPublicQuestion(question) },
      });
    }
  }

  isOnline(userId: string) {
    return this.players.has(userId);
  }

  onlineUsers(): OnlineUser[] {
    return [...this.players.values()].map((p) => ({
      id: p.id,
      name: p.name,
      inGame: this.userGame.has(p.id),
    }));
  }

  // -------------------------------------------------------------------------
  // Messages
  // -------------------------------------------------------------------------

  handle(userId: string, message: ClientMessage) {
    if (!this.players.has(userId)) return;

    switch (message.type) {
      case "PLAY_GAME":
        return this.playGame(userId, message.payload?.targetUserId);
      case "ACCEPT_GAME":
        return this.acceptGame(userId, message.payload.gameId);
      case "CANCEL_SEARCH":
        this.cancelPendingFor(userId);
        return this.send(userId, { type: "SEARCH_CANCELLED", payload: {} });
      case "SUBMIT_ANSWER":
        return this.submitAnswer(
          userId,
          message.payload.gameId,
          message.payload.questionId,
          message.payload.answer,
        );
      case "LEAVE_GAME":
        return this.leaveGame(userId, message.payload.gameId);
    }
  }

  private error(userId: string, message: string) {
    this.send(userId, { type: "ERROR", payload: { message } });
  }

  private playGame(userId: string, targetUserId?: string) {
    if (this.userGame.has(userId)) {
      return this.error(userId, "You are already in a game.");
    }

    // A user has at most one outstanding request at a time.
    this.cancelPendingFor(userId);

    if (targetUserId) {
      if (targetUserId === userId) return this.error(userId, "You can't challenge yourself.");
      if (!this.players.has(targetUserId)) return this.error(userId, "That player is offline.");
      if (this.userGame.has(targetUserId)) {
        return this.error(userId, "That player is already in a game.");
      }

      // If the target already challenged us, treat this as accepting.
      for (const game of this.pending.values()) {
        if (game.adminId === targetUserId && game.targetUserId === userId) {
          return this.startGame(game, userId);
        }
      }

      const game = this.createPending(userId, targetUserId);
      this.notifyRequest(game, targetUserId);
      return;
    }

    // Quick match: join the oldest open request from an available player.
    for (const game of this.pending.values()) {
      if (!game.targetUserId && game.adminId !== userId && !this.userGame.has(game.adminId)) {
        return this.startGame(game, userId);
      }
    }

    const game = this.createPending(userId);
    for (const player of this.players.values()) {
      if (player.id !== userId && !this.userGame.has(player.id)) {
        this.notifyRequest(game, player.id);
      }
    }
  }

  private createPending(adminId: string, targetUserId?: string): PendingGame {
    const game: PendingGame = {
      id: crypto.randomUUID(),
      adminId,
      targetUserId,
      notified: new Set(),
    };
    this.pending.set(game.id, game);
    this.send(adminId, { type: "SEARCHING", payload: { gameId: game.id, targetUserId } });
    return game;
  }

  private notifyRequest(game: PendingGame, userId: string) {
    const admin = this.players.get(game.adminId);
    if (!admin) return;
    game.notified.add(userId);
    this.send(userId, {
      type: "GAME_REQUEST",
      payload: {
        gameId: game.id,
        from: { id: admin.id, name: admin.name },
        direct: Boolean(game.targetUserId),
      },
    });
  }

  private acceptGame(userId: string, gameId: string) {
    if (this.userGame.has(userId)) return this.error(userId, "You are already in a game.");

    const game = this.pending.get(gameId);
    if (!game || game.adminId === userId || this.userGame.has(game.adminId)) {
      this.send(userId, { type: "GAME_REQUEST_CANCELLED", payload: { gameId } });
      return this.error(userId, "That challenge is no longer available.");
    }
    if (game.targetUserId && game.targetUserId !== userId) {
      return this.error(userId, "That challenge was meant for someone else.");
    }
    this.startGame(game, userId);
  }

  /** Remove a pending request and tell everyone who saw it. */
  private dropPending(game: PendingGame) {
    this.pending.delete(game.id);
    for (const uid of game.notified) {
      this.send(uid, { type: "GAME_REQUEST_CANCELLED", payload: { gameId: game.id } });
    }
  }

  private cancelPendingFor(userId: string) {
    for (const game of [...this.pending.values()]) {
      if (game.adminId === userId || game.targetUserId === userId) {
        this.dropPending(game);
        if (game.adminId !== userId) {
          // The challenger's target went away.
          this.send(game.adminId, { type: "SEARCH_CANCELLED", payload: {} });
        }
      }
    }
  }

  private startGame(pendingGame: PendingGame, joinerId: string) {
    const admin = this.players.get(pendingGame.adminId);
    const joiner = this.players.get(joinerId);
    if (!admin || !joiner) return;

    this.dropPending(pendingGame);
    this.cancelPendingFor(admin.id);
    this.cancelPendingFor(joiner.id);

    const questions = this.generate();
    const now = this.now();
    const game: RunningGame = {
      id: pendingGame.id,
      members: [admin, joiner],
      questions,
      progress: new Map([
        [admin.id, 0],
        [joiner.id, 0],
      ]),
      cooldownUntil: new Map(),
      answers: [],
      startedAt: new Date(now),
      endsAt: now + this.gameDurationMs,
      timer: null,
      ended: false,
    };

    this.running.set(game.id, game);
    this.userGame.set(admin.id, game.id);
    this.userGame.set(joiner.id, game.id);

    game.timer = setTimeout(() => {
      const [a, b] = game.members;
      const scoreA = game.progress.get(a.id) ?? 0;
      const scoreB = game.progress.get(b.id) ?? 0;
      const winner = scoreA === scoreB ? null : scoreA > scoreB ? a.id : b.id;
      void this.endGame(game, "TIMEOUT", winner);
    }, this.gameDurationMs);

    for (const member of game.members) {
      const opponent = game.members.find((m) => m.id !== member.id)!;
      this.send(member.id, {
        type: "GAME_START",
        payload: {
          gameId: game.id,
          opponent: { id: opponent.id, name: opponent.name },
          totalQuestions: questions.length,
          endsAt: game.endsAt,
        },
      });
      this.send(member.id, {
        type: "QUESTION",
        payload: { gameId: game.id, index: 0, question: toPublicQuestion(questions[0]!) },
      });
    }

    this.log(`Game ${game.id} started: ${admin.name} vs ${joiner.name}`);
    this.broadcastOnlineUsers();
  }

  private submitAnswer(userId: string, gameId: string, questionId: string, answer: number) {
    const game = this.running.get(gameId);
    if (!game || game.ended || !game.progress.has(userId)) return;

    const now = this.now();
    if ((game.cooldownUntil.get(userId) ?? 0) > now) return;

    const index = game.progress.get(userId)!;
    const question = game.questions[index];
    // Only the player's *current* question counts — no replaying old answers.
    if (!question || question.id !== questionId) return;

    game.answers.push({ questionId, userId, answer, createdAt: new Date(now) });

    const correct = answer === question.answer;
    if (!correct) {
      game.cooldownUntil.set(userId, now + WRONG_ANSWER_COOLDOWN_MS);
      this.send(userId, {
        type: "ANSWER_RESULT",
        payload: { gameId, questionId, correct: false, solved: index },
      });
      return;
    }

    const solved = index + 1;
    game.progress.set(userId, solved);
    this.send(userId, {
      type: "ANSWER_RESULT",
      payload: { gameId, questionId, correct: true, solved },
    });

    const opponent = game.members.find((m) => m.id !== userId)!;
    this.send(opponent.id, {
      type: "OPPONENT_PROGRESS",
      payload: { gameId, opponentSolved: solved },
    });

    if (solved >= game.questions.length) {
      void this.endGame(game, "COMPLETED", userId);
      return;
    }

    this.send(userId, {
      type: "QUESTION",
      payload: { gameId, index: solved, question: toPublicQuestion(game.questions[solved]!) },
    });
  }

  private leaveGame(userId: string, gameId: string) {
    const game = this.running.get(gameId);
    if (!game || !game.progress.has(userId)) return;
    const opponent = game.members.find((m) => m.id !== userId)!;
    void this.endGame(game, "FORFEIT", opponent.id);
  }

  private async endGame(game: RunningGame, reason: GameEndReason, winnerId: string | null) {
    if (game.ended) return;
    game.ended = true;
    if (game.timer) clearTimeout(game.timer);

    this.running.delete(game.id);
    for (const member of game.members) {
      if (this.userGame.get(member.id) === game.id) this.userGame.delete(member.id);
      const timer = this.disconnectTimers.get(member.id);
      if (timer) {
        clearTimeout(timer);
        this.disconnectTimers.delete(member.id);
      }
    }

    const endedAt = new Date(this.now());
    const scores = Object.fromEntries(game.members.map((m) => [m.id, game.progress.get(m.id) ?? 0]));
    const finished: FinishedGame = {
      id: game.id,
      members: game.members,
      questions: game.questions,
      answers: game.answers,
      scores,
      winnerId,
      reason,
      startedAt: game.startedAt,
      endedAt,
      durationMs: endedAt.getTime() - game.startedAt.getTime(),
    };

    let ratings: RatingUpdate | null = null;
    try {
      ratings = await this.persist(finished);
    } catch (err) {
      this.log(`Failed to persist game ${game.id}:`, err);
    }

    for (const member of game.members) {
      const opponent = game.members.find((m) => m.id !== member.id)!;
      const result: GameResult =
        winnerId === null ? "DRAW" : winnerId === member.id ? "WIN" : "LOSS";
      this.send(member.id, {
        type: "GAME_OVER",
        payload: {
          gameId: game.id,
          result,
          reason,
          yourScore: scores[member.id] ?? 0,
          opponentScore: scores[opponent.id] ?? 0,
          opponentName: opponent.name,
          rating: ratings?.[member.id]?.rating ?? null,
          ratingDelta: ratings?.[member.id]?.delta ?? null,
        },
      });
    }

    this.log(`Game ${game.id} ended (${reason}), winner: ${winnerId ?? "draw"}`);
    this.broadcastOnlineUsers();
  }

  /** Stop all timers (used on shutdown and in tests). */
  dispose() {
    for (const game of this.running.values()) {
      if (game.timer) clearTimeout(game.timer);
    }
    for (const timer of this.disconnectTimers.values()) clearTimeout(timer);
  }

  private broadcastOnlineUsers() {
    const message: ServerMessage = { type: "ONLINE_USERS", payload: { users: this.onlineUsers() } };
    for (const id of this.players.keys()) this.send(id, message);
  }
}

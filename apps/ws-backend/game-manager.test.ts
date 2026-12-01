import { afterEach, describe, expect, test } from "bun:test";
import type { ServerMessage } from "@repo/common";
import { GameManager } from "./game-manager";
import type { FinishedGame, Question } from "./types";
import { generateQuestions, toPublicQuestion } from "./utils";
import { computeElo } from "./elo";

const QUESTIONS: Question[] = [
  { id: "q1", operation1: 2, operation2: 3, sign: "ADD", answer: 5 },
  { id: "q2", operation1: 9, operation2: 4, sign: "SUBTRACT", answer: 5 },
  { id: "q3", operation1: 3, operation2: 4, sign: "MULTIPLY", answer: 12 },
];

type Setup = {
  manager: GameManager;
  inbox: Map<string, ServerMessage[]>;
  persisted: FinishedGame[];
  clock: { t: number };
};

let managers: GameManager[] = [];

const setup = (opts: { gameDurationMs?: number; reconnectGraceMs?: number } = {}): Setup => {
  const inbox = new Map<string, ServerMessage[]>();
  const persisted: FinishedGame[] = [];
  const clock = { t: 1_000_000 };
  const manager = new GameManager({
    send: (userId, message) => {
      if (!inbox.has(userId)) inbox.set(userId, []);
      inbox.get(userId)!.push(message);
    },
    persist: async (game) => {
      persisted.push(game);
      return Object.fromEntries(game.members.map((m) => [m.id, { rating: 1216, delta: 16 }]));
    },
    generate: () => QUESTIONS.map((q) => ({ ...q })),
    now: () => clock.t,
    log: () => {},
    ...opts,
  });
  managers.push(manager);
  manager.addPlayer({ id: "alice", name: "alice" });
  manager.addPlayer({ id: "bob", name: "bob" });
  return { manager, inbox, persisted, clock };
};

afterEach(() => {
  managers.forEach((m) => m.dispose());
  managers = [];
});

const last = (inbox: Setup["inbox"], userId: string, type: ServerMessage["type"]) =>
  [...(inbox.get(userId) ?? [])].reverse().find((m) => m.type === type);

const all = (inbox: Setup["inbox"], userId: string, type: ServerMessage["type"]) =>
  (inbox.get(userId) ?? []).filter((m) => m.type === type);

const flush = () => new Promise((r) => setTimeout(r, 0));

const startQuickMatch = ({ manager, inbox }: Setup) => {
  manager.handle("alice", { type: "PLAY_GAME" });
  const request = last(inbox, "bob", "GAME_REQUEST");
  if (request?.type !== "GAME_REQUEST") throw new Error("no request");
  manager.handle("bob", { type: "PLAY_GAME" });
  const start = last(inbox, "alice", "GAME_START");
  if (start?.type !== "GAME_START") throw new Error("no start");
  return start.payload.gameId;
};

const answer = (s: Setup, userId: string, gameId: string, questionId: string, value: number) =>
  s.manager.handle(userId, {
    type: "SUBMIT_ANSWER",
    payload: { gameId, questionId, answer: value },
  });

describe("questions", () => {
  test("never expose the answer", () => {
    for (const q of generateQuestions(50)) {
      expect("answer" in toPublicQuestion(q)).toBe(false);
    }
  });

  test("are well-formed", () => {
    for (const q of generateQuestions(500)) {
      const expected = {
        ADD: q.operation1 + q.operation2,
        SUBTRACT: q.operation1 - q.operation2,
        MULTIPLY: q.operation1 * q.operation2,
        DIVIDE: q.operation1 / q.operation2,
      }[q.sign];
      expect(q.answer).toBe(expected);
      expect(Number.isInteger(q.answer)).toBe(true);
      expect(q.answer).toBeGreaterThan(0);
    }
  });
});

describe("elo", () => {
  test("equal ratings swing by half K", () => {
    expect(computeElo(1200, 1200, 1)).toMatchObject({ ratingA: 1216, ratingB: 1184 });
    expect(computeElo(1200, 1200, 0.5).deltaA).toBe(0);
  });

  test("is zero-sum", () => {
    const r = computeElo(1500, 1100, 0);
    expect(r.deltaA + r.deltaB).toBe(0);
    expect(r.deltaA).toBeLessThan(-16);
  });
});

describe("matchmaking", () => {
  test("quick match pairs two players and hides answers", () => {
    const s = setup();
    const gameId = startQuickMatch(s);
    const question = last(s.inbox, "bob", "QUESTION");
    expect(question?.type === "QUESTION" && question.payload.gameId).toBe(gameId);
    expect(JSON.stringify(s.inbox.get("bob"))).not.toContain('"answer"');
  });

  test("a player cannot match with themselves", () => {
    const s = setup();
    s.manager.handle("alice", { type: "PLAY_GAME" });
    s.manager.handle("alice", { type: "PLAY_GAME" });
    expect(last(s.inbox, "alice", "GAME_START")).toBeUndefined();
  });

  test("cancel search withdraws the request from others", () => {
    const s = setup();
    s.manager.handle("alice", { type: "PLAY_GAME" });
    s.manager.handle("alice", { type: "CANCEL_SEARCH" });
    expect(last(s.inbox, "bob", "GAME_REQUEST_CANCELLED")).toBeDefined();
    s.manager.handle("bob", { type: "PLAY_GAME" });
    expect(last(s.inbox, "bob", "GAME_START")).toBeUndefined();
  });

  test("direct challenge only notifies and accepts the target", () => {
    const s = setup();
    s.manager.addPlayer({ id: "carol", name: "carol" });
    s.manager.handle("alice", { type: "PLAY_GAME", payload: { targetUserId: "bob" } });
    expect(last(s.inbox, "carol", "GAME_REQUEST")).toBeUndefined();
    const req = last(s.inbox, "bob", "GAME_REQUEST");
    if (req?.type !== "GAME_REQUEST") throw new Error("no request");
    expect(req.payload.direct).toBe(true);

    s.manager.handle("carol", { type: "ACCEPT_GAME", payload: { gameId: req.payload.gameId } });
    expect(last(s.inbox, "carol", "GAME_START")).toBeUndefined();

    s.manager.handle("bob", { type: "ACCEPT_GAME", payload: { gameId: req.payload.gameId } });
    expect(last(s.inbox, "alice", "GAME_START")).toBeDefined();
  });

  test("players in a game cannot queue again", () => {
    const s = setup();
    startQuickMatch(s);
    s.manager.handle("alice", { type: "PLAY_GAME" });
    const err = last(s.inbox, "alice", "ERROR");
    expect(err?.type === "ERROR" && err.payload.message).toContain("already in a game");
  });
});

describe("gameplay", () => {
  test("old answers cannot be replayed to advance", () => {
    const s = setup();
    const gameId = startQuickMatch(s);
    answer(s, "alice", gameId, "q1", 5);
    answer(s, "alice", gameId, "q1", 5);
    answer(s, "alice", gameId, "q1", 5);
    const results = all(s.inbox, "alice", "ANSWER_RESULT");
    expect(results).toHaveLength(1);
  });

  test("answers to future questions are ignored", () => {
    const s = setup();
    const gameId = startQuickMatch(s);
    answer(s, "alice", gameId, "q3", 12);
    expect(all(s.inbox, "alice", "ANSWER_RESULT")).toHaveLength(0);
  });

  test("non-members cannot submit", () => {
    const s = setup();
    s.manager.addPlayer({ id: "eve", name: "eve" });
    const gameId = startQuickMatch(s);
    answer(s, "eve", gameId, "q1", 5);
    expect(all(s.inbox, "eve", "ANSWER_RESULT")).toHaveLength(0);
    expect(all(s.inbox, "bob", "OPPONENT_PROGRESS")).toHaveLength(0);
  });

  test("wrong answers trigger a cooldown", () => {
    const s = setup();
    const gameId = startQuickMatch(s);
    answer(s, "alice", gameId, "q1", 99);
    answer(s, "alice", gameId, "q1", 5); // still cooling down — dropped
    expect(all(s.inbox, "alice", "ANSWER_RESULT")).toHaveLength(1);
    s.clock.t += 600;
    answer(s, "alice", gameId, "q1", 5);
    const res = last(s.inbox, "alice", "ANSWER_RESULT");
    expect(res?.type === "ANSWER_RESULT" && res.payload.correct).toBe(true);
  });

  test("finishing all questions wins, notifies both and persists", async () => {
    const s = setup();
    const gameId = startQuickMatch(s);
    answer(s, "bob", gameId, "q1", 5);
    answer(s, "alice", gameId, "q1", 5);
    answer(s, "alice", gameId, "q2", 5);
    answer(s, "alice", gameId, "q3", 12);
    await flush();

    const aliceOver = last(s.inbox, "alice", "GAME_OVER");
    const bobOver = last(s.inbox, "bob", "GAME_OVER");
    expect(aliceOver?.type === "GAME_OVER" && aliceOver.payload).toMatchObject({
      result: "WIN",
      reason: "COMPLETED",
      yourScore: 3,
      opponentScore: 1,
      rating: 1216,
    });
    expect(bobOver?.type === "GAME_OVER" && bobOver.payload.result).toBe("LOSS");
    expect(s.persisted).toHaveLength(1);
    expect(s.persisted[0]!.winnerId).toBe("alice");

    // Game is gone: both can queue again.
    s.manager.handle("alice", { type: "PLAY_GAME" });
    expect(last(s.inbox, "alice", "SEARCHING")).toBeDefined();
  });

  test("timeout ends the game as a draw on equal scores", async () => {
    const s = setup({ gameDurationMs: 20 });
    startQuickMatch(s);
    await new Promise((r) => setTimeout(r, 40));
    const over = last(s.inbox, "alice", "GAME_OVER");
    expect(over?.type === "GAME_OVER" && over.payload).toMatchObject({
      result: "DRAW",
      reason: "TIMEOUT",
    });
  });

  test("leaving forfeits to the opponent", async () => {
    const s = setup();
    const gameId = startQuickMatch(s);
    s.manager.handle("alice", { type: "LEAVE_GAME", payload: { gameId } });
    await flush();
    const over = last(s.inbox, "bob", "GAME_OVER");
    expect(over?.type === "GAME_OVER" && over.payload).toMatchObject({
      result: "WIN",
      reason: "FORFEIT",
    });
  });

  test("disconnect forfeits after the grace period", async () => {
    const s = setup({ reconnectGraceMs: 10 });
    startQuickMatch(s);
    s.manager.removePlayer("alice");
    await new Promise((r) => setTimeout(r, 30));
    const over = last(s.inbox, "bob", "GAME_OVER");
    expect(over?.type === "GAME_OVER" && over.payload.result).toBe("WIN");
  });

  test("reconnecting within the grace period resumes the game", async () => {
    const s = setup({ reconnectGraceMs: 30 });
    const gameId = startQuickMatch(s);
    answer(s, "alice", gameId, "q1", 5);
    s.manager.removePlayer("alice");
    s.inbox.set("alice", []);
    s.manager.addPlayer({ id: "alice", name: "alice" });
    await new Promise((r) => setTimeout(r, 50));

    expect(last(s.inbox, "bob", "GAME_OVER")).toBeUndefined();
    const q = last(s.inbox, "alice", "QUESTION");
    expect(q?.type === "QUESTION" && q.payload).toMatchObject({ index: 1, gameId });
  });
});

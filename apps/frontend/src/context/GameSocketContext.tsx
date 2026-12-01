"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthContext";
import type {
  ClientMessage,
  GameEndReason,
  GameResult,
  OnlineUser,
  PublicQuestion,
  ServerMessage,
} from "@/types/ws";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8080";
const MAX_RECONNECT_DELAY_MS = 10_000;

type ConnectionStatus = "idle" | "connecting" | "connected" | "disconnected";

export type GameRequest = {
  gameId: string;
  from: { id: string; name: string };
  direct: boolean;
};

export type GameOver = {
  gameId: string;
  result: GameResult;
  reason: GameEndReason;
  yourScore: number;
  opponentScore: number;
  opponentName: string;
  rating: number | null;
  ratingDelta: number | null;
};

export type ActiveGame = {
  gameId: string;
  opponent: { id: string; name: string };
  totalQuestions: number;
  endsAt: number;
  question: PublicQuestion | null;
  questionIndex: number;
  solved: number;
  opponentSolved: number;
  /** Bumped on every server verdict so the UI can animate it. */
  lastResult: { correct: boolean; at: number } | null;
};

type GameSocketContextValue = {
  status: ConnectionStatus;
  onlineUsers: OnlineUser[];
  gameRequests: GameRequest[];
  /** Set while we're waiting for an opponent; targetUserId for direct challenges. */
  searching: { gameId: string; targetUserId?: string } | null;
  game: ActiveGame | null;
  gameOver: GameOver | null;
  lastError: string | null;
  playGame: (targetUserId?: string) => void;
  acceptGame: (gameId: string) => void;
  dismissGameRequest: (gameId: string) => void;
  cancelSearch: () => void;
  submitAnswer: (answer: number) => void;
  leaveGame: () => void;
  resetGame: () => void;
  clearError: () => void;
};

const GameSocketContext = createContext<GameSocketContextValue | null>(null);

export function GameSocketProvider({ children }: { children: React.ReactNode }) {
  const { token, user, status: authStatus, refreshUser } = useAuth();
  const userId = user?.id;
  const router = useRouter();
  const wsRef = useRef<WebSocket | null>(null);

  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [gameRequests, setGameRequests] = useState<GameRequest[]>([]);
  const [searching, setSearching] = useState<GameSocketContextValue["searching"]>(null);
  const [game, setGame] = useState<ActiveGame | null>(null);
  const [gameOver, setGameOver] = useState<GameOver | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  // Keep the latest callbacks reachable from the long-lived socket handler.
  const handlersRef = useRef({ router, refreshUser });
  useEffect(() => {
    handlersRef.current = { router, refreshUser };
  }, [router, refreshUser]);

  useEffect(() => {
    if (authStatus !== "authenticated" || !token || !userId) {
      setStatus("idle");
      return;
    }

    let disposed = false;
    let attempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

    const handleMessage = (message: ServerMessage) => {
      switch (message.type) {
        case "ONLINE_USERS":
          setOnlineUsers(message.payload.users.filter((u) => u.id !== userId));
          return;

        case "GAME_REQUEST":
          setGameRequests((prev) => [
            ...prev.filter((r) => r.gameId !== message.payload.gameId),
            message.payload,
          ]);
          return;

        case "GAME_REQUEST_CANCELLED":
          setGameRequests((prev) => prev.filter((r) => r.gameId !== message.payload.gameId));
          return;

        case "SEARCHING":
          setSearching(message.payload);
          return;

        case "SEARCH_CANCELLED":
          setSearching(null);
          return;

        case "GAME_START": {
          const { gameId, opponent, totalQuestions, endsAt } = message.payload;
          setSearching(null);
          setGameRequests([]);
          setGameOver(null);
          setGame((prev) =>
            prev?.gameId === gameId
              ? { ...prev, opponent, totalQuestions, endsAt }
              : {
                  gameId,
                  opponent,
                  totalQuestions,
                  endsAt,
                  question: null,
                  questionIndex: 0,
                  solved: 0,
                  opponentSolved: 0,
                  lastResult: null,
                },
          );
          handlersRef.current.router.push(`/game/${gameId}`);
          return;
        }

        case "QUESTION":
          setGame((prev) =>
            prev && prev.gameId === message.payload.gameId
              ? {
                  ...prev,
                  question: message.payload.question,
                  questionIndex: message.payload.index,
                  solved: message.payload.index,
                }
              : prev,
          );
          return;

        case "ANSWER_RESULT":
          setGame((prev) =>
            prev && prev.gameId === message.payload.gameId
              ? {
                  ...prev,
                  solved: message.payload.solved,
                  lastResult: { correct: message.payload.correct, at: Date.now() },
                }
              : prev,
          );
          return;

        case "OPPONENT_PROGRESS":
          setGame((prev) =>
            prev && prev.gameId === message.payload.gameId
              ? { ...prev, opponentSolved: message.payload.opponentSolved }
              : prev,
          );
          return;

        case "GAME_OVER":
          setGameOver(message.payload);
          setGame((prev) =>
            prev && prev.gameId === message.payload.gameId
              ? {
                  ...prev,
                  question: null,
                  solved: message.payload.yourScore,
                  opponentSolved: message.payload.opponentScore,
                }
              : prev,
          );
          void handlersRef.current.refreshUser();
          return;

        case "ERROR":
          setLastError(message.payload.message);
          return;
      }
    };

    const connect = () => {
      if (disposed) return;
      setStatus("connecting");
      const ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token)}`);
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setStatus("connected");
      };

      ws.onmessage = (event) => {
        try {
          handleMessage(JSON.parse(event.data) as ServerMessage);
        } catch {
          // Ignore malformed frames.
        }
      };

      ws.onclose = (event) => {
        if (wsRef.current === ws) wsRef.current = null;
        setStatus("disconnected");
        setSearching(null);
        setGameRequests([]);
        // 4000: replaced by another tab, 4001: bad token — don't fight either.
        if (disposed || event.code === 4000 || event.code === 4001) return;
        const delay = Math.min(1000 * 2 ** attempt, MAX_RECONNECT_DELAY_MS);
        attempt += 1;
        reconnectTimer = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [authStatus, token, userId]);

  const send = useCallback((message: ClientMessage) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setLastError("Not connected to the arena. Reconnecting…");
      return false;
    }
    ws.send(JSON.stringify(message));
    return true;
  }, []);

  const playGame = useCallback(
    (targetUserId?: string) => {
      setGameOver(null);
      send({ type: "PLAY_GAME", payload: targetUserId ? { targetUserId } : {} });
    },
    [send],
  );

  const acceptGame = useCallback(
    (gameId: string) => {
      setGameRequests((prev) => prev.filter((r) => r.gameId !== gameId));
      send({ type: "ACCEPT_GAME", payload: { gameId } });
    },
    [send],
  );

  const dismissGameRequest = useCallback((gameId: string) => {
    setGameRequests((prev) => prev.filter((r) => r.gameId !== gameId));
  }, []);

  const cancelSearch = useCallback(() => {
    send({ type: "CANCEL_SEARCH" });
    setSearching(null);
  }, [send]);

  const submitAnswer = useCallback(
    (answer: number) => {
      if (!game?.question) return;
      send({
        type: "SUBMIT_ANSWER",
        payload: { gameId: game.gameId, questionId: game.question.id, answer },
      });
    },
    [game?.gameId, game?.question, send],
  );

  const leaveGame = useCallback(() => {
    if (game && !gameOver) send({ type: "LEAVE_GAME", payload: { gameId: game.gameId } });
  }, [game, gameOver, send]);

  const resetGame = useCallback(() => {
    setGame(null);
    setGameOver(null);
  }, []);

  const clearError = useCallback(() => setLastError(null), []);

  const value = useMemo(
    () => ({
      status,
      onlineUsers,
      gameRequests,
      searching,
      game,
      gameOver,
      lastError,
      playGame,
      acceptGame,
      dismissGameRequest,
      cancelSearch,
      submitAnswer,
      leaveGame,
      resetGame,
      clearError,
    }),
    [
      status,
      onlineUsers,
      gameRequests,
      searching,
      game,
      gameOver,
      lastError,
      playGame,
      acceptGame,
      dismissGameRequest,
      cancelSearch,
      submitAnswer,
      leaveGame,
      resetGame,
      clearError,
    ],
  );

  return <GameSocketContext.Provider value={value}>{children}</GameSocketContext.Provider>;
}

export const useGameSocket = () => {
  const ctx = useContext(GameSocketContext);
  if (!ctx) {
    throw new Error("useGameSocket must be used within GameSocketProvider");
  }
  return ctx;
};

"use client";

import { createContext, useContext, useEffect, useCallback, useState, useRef } from "react";
import { useAuth } from "./AuthContext";
import { useRouter } from "next/navigation";
import type { OnlineUser, ServerMessage, WsQuestion } from "@/types/ws";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8080";

type ConnectionStatus = "idle" | "connecting" | "connected" | "disconnected";
type CurrentQuestion = { gameId: string; question: WsQuestion | null } | null;

type GameSocketContextValue = {
  status: ConnectionStatus;
  onlineUsers: OnlineUser[];
  pendingGameRequest: { gameId: string } | null;
  isSearching: boolean;
  currentQuestion: CurrentQuestion;
  opponent: { id: string; name: string } | null;
  opponentSolved: number;
  playGame: () => void;
  dismissGameRequest: () => void;
  submitAnswer: (gameId: string, questionId: string, answer: number) => void;
  resetGame: () => void;
};

const GameSocketContext = createContext<GameSocketContextValue | null>(null);

export function GameSocketProvider({ children }: { children: React.ReactNode }) {
  const { token, user, status: authStatus } = useAuth();
  const router = useRouter();
  const wsRef = useRef<WebSocket | null>(null);
  const knownGameIds = useRef<Set<string>>(new Set());
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [pendingGameRequest, setPendingGameRequest] = useState<{ gameId: string } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<CurrentQuestion>(null);
  const [opponent, setOpponent] = useState<{ id: string; name: string } | null>(null);
  const [opponentSolved, setOpponentSolved] = useState(0);

  useEffect(() => {
    if (authStatus !== "authenticated" || !token || !user) {
      return;
    }

    setStatus("connecting");
    const ws = new WebSocket(`${WS_URL}?token=${token}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");
    };

    ws.onclose = () => {
      setStatus("disconnected");
    };

    ws.onerror = () => {
      setStatus("disconnected");
    };

    ws.onmessage = (event) => {
      let message: ServerMessage;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }

      if (message.type === "ONLINE_USERS") {
        const entries = message.payload.user;
        setOnlineUsers(
          entries
            .filter(([id]) => id !== user.id)
            .map(([id, val]) => ({ id, name: val.name }))
        );
        return;
      }

      if (message.type === "GAME_REQUEST") {
        setPendingGameRequest({ gameId: message.payload.gameId });
        return;
      }

      if (message.type === "QUESTION") {
        const { gameId, question, opponent: opp } = message.payload;
        setCurrentQuestion({ gameId, question });
        if (opp) {
          setOpponent(opp);
        }
        setIsSearching(false);
        setPendingGameRequest(null);
        if (!knownGameIds.current.has(gameId)) {
          knownGameIds.current.add(gameId);
          setOpponentSolved(0);
          router.push(`/game/${gameId}`);
        }
        return;
      }

      if (message.type === "OPPONENT_PROGRESS") {
        setOpponentSolved(message.payload.opponentSolved);
        if (message.payload.opponentName) {
          setOpponent((prev) =>
            prev
              ? { ...prev, name: message.payload.opponentName! }
              : { id: "", name: message.payload.opponentName! }
          );
        }
        return;
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [authStatus, token, user, router]);

  const playGame = useCallback(() => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    setIsSearching(true);
    wsRef.current.send(JSON.stringify({ type: "PLAY_GAME", payload: {} }));
  }, []);

  const dismissGameRequest = useCallback(() => {
    setPendingGameRequest(null);
  }, []);

  const submitAnswer = useCallback(
    (gameId: string, questionId: string, answer: number) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      wsRef.current.send(
        JSON.stringify({
          type: "SUBMIT_ANSWER",
          payload: { gameId, questionId, answer },
        })
      );
    },
    []
  );

  const resetGame = useCallback(() => {
    setCurrentQuestion(null);
    setOpponent(null);
    setOpponentSolved(0);
  }, []);

  return (
    <GameSocketContext.Provider
      value={{
        status,
        onlineUsers,
        pendingGameRequest,
        isSearching,
        currentQuestion,
        opponent,
        opponentSolved,
        playGame,
        dismissGameRequest,
        submitAnswer,
        resetGame,
      }}
    >
      {children}
    </GameSocketContext.Provider>
  );
}

export const useGameSocket = () => {
  const ctx = useContext(GameSocketContext);
  if (!ctx) {
    throw new Error("useGameSocket must be used within GameSocketProvider");
  }
  return ctx;
};
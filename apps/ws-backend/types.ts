import type { GameEndReason, PublicQuestion } from "@repo/common";

export type Question = PublicQuestion & { answer: number };

export type Player = { id: string; name: string };

export type SubmittedAnswer = {
  questionId: string;
  userId: string;
  answer: number;
  createdAt: Date;
};

export type PendingGame = {
  id: string;
  adminId: string;
  /** Set for a direct challenge; only this user may accept. */
  targetUserId?: string;
  /** Users who were notified, so they can be told when the request goes away. */
  notified: Set<string>;
};

export type RunningGame = {
  id: string;
  members: [Player, Player];
  questions: Question[];
  progress: Map<string, number>;
  cooldownUntil: Map<string, number>;
  answers: SubmittedAnswer[];
  startedAt: Date;
  endsAt: number;
  timer: ReturnType<typeof setTimeout> | null;
  ended: boolean;
};

export type FinishedGame = {
  id: string;
  members: [Player, Player];
  questions: Question[];
  answers: SubmittedAnswer[];
  scores: Record<string, number>;
  /** userId of the winner, or null for a draw. */
  winnerId: string | null;
  reason: GameEndReason;
  startedAt: Date;
  endedAt: Date;
  durationMs: number;
};

export type RatingUpdate = Record<string, { rating: number; delta: number }>;

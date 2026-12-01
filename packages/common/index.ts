import z from "zod";

// ---------------------------------------------------------------------------
// Game constants (shared by ws-backend and frontend)
// ---------------------------------------------------------------------------

export const QUESTIONS_PER_GAME = 6;
export const GAME_DURATION_MS = 60_000;
export const WRONG_ANSWER_COOLDOWN_MS = 500;
export const DEFAULT_RATING = 1200;

// ---------------------------------------------------------------------------
// Auth schemas
// ---------------------------------------------------------------------------

const emailField = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

export const registerSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password is too long"),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required").max(128, "Password is too long"),
});

export const zodErrorMessage = ({ error }: { error: z.ZodError }) => {
  // Never echo `issue.input` back: it can contain the submitted password.
  return error.issues
    .map((issue) => {
      const path = issue.path.join(".");
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join(", ");
};

// ---------------------------------------------------------------------------
// WebSocket protocol
// ---------------------------------------------------------------------------

export type QuestionSign = "ADD" | "SUBTRACT" | "MULTIPLY" | "DIVIDE";

/** Question as sent to clients — never includes the answer. */
export type PublicQuestion = {
  id: string;
  operation1: number;
  operation2: number;
  sign: QuestionSign;
};

export type OnlineUser = { id: string; name: string; inGame: boolean };

export type GameResult = "WIN" | "LOSS" | "DRAW";
export type GameEndReason = "COMPLETED" | "TIMEOUT" | "FORFEIT";

export const clientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("PLAY_GAME"),
    payload: z.object({ targetUserId: z.string().min(1).optional() }).optional(),
  }),
  z.object({
    type: z.literal("ACCEPT_GAME"),
    payload: z.object({ gameId: z.string().min(1) }),
  }),
  z.object({ type: z.literal("CANCEL_SEARCH") }),
  z.object({
    type: z.literal("SUBMIT_ANSWER"),
    payload: z.object({
      gameId: z.string().min(1),
      questionId: z.string().min(1),
      answer: z.number().int().safe(),
    }),
  }),
  z.object({
    type: z.literal("LEAVE_GAME"),
    payload: z.object({ gameId: z.string().min(1) }),
  }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

export type ServerMessage =
  | { type: "ONLINE_USERS"; payload: { users: OnlineUser[] } }
  | {
      type: "GAME_REQUEST";
      payload: { gameId: string; from: { id: string; name: string }; direct: boolean };
    }
  | { type: "GAME_REQUEST_CANCELLED"; payload: { gameId: string } }
  | { type: "SEARCHING"; payload: { gameId: string; targetUserId?: string } }
  | { type: "SEARCH_CANCELLED"; payload: Record<string, never> }
  | {
      type: "GAME_START";
      payload: {
        gameId: string;
        opponent: { id: string; name: string };
        totalQuestions: number;
        endsAt: number;
      };
    }
  | {
      type: "QUESTION";
      payload: { gameId: string; index: number; question: PublicQuestion };
    }
  | {
      type: "ANSWER_RESULT";
      payload: { gameId: string; questionId: string; correct: boolean; solved: number };
    }
  | { type: "OPPONENT_PROGRESS"; payload: { gameId: string; opponentSolved: number } }
  | {
      type: "GAME_OVER";
      payload: {
        gameId: string;
        result: GameResult;
        reason: GameEndReason;
        yourScore: number;
        opponentScore: number;
        opponentName: string;
        rating: number | null;
        ratingDelta: number | null;
      };
    }
  | { type: "ERROR"; payload: { message: string } };

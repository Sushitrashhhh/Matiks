export type questionSign = "PLUS" | "MINUS" | "MULTIPLICATION" | "DIVIDE";

export type WsQuestion = {
  id: string;
  operation1: number;
  operation2: number;
  sign: questionSign;
  answer: number;
};

export type OnlineUser = {
  id: string;
  name: string;
};

export type OnlineUserEntry = [string, { id: string; name: string; ws?: unknown }];

export type ServerMessage =
  | { type: "ONLINE_USERS"; payload: { user: OnlineUserEntry[] } }
  | { type: "GAME_REQUEST"; payload: { gameId: string } }
  | {
      type: "QUESTION";
      payload: {
        gameId: string;
        question: WsQuestion | null;
        opponent?: { id: string; name: string };
      };
    }
  | {
      type: "OPPONENT_PROGRESS";
      payload: {
        gameId: string;
        opponentSolved: number;
        opponentName?: string;
      };
    }
  | { type: "ERROR"; payload: { message: string } };

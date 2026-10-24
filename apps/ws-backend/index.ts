import { WebSocketServer, WebSocket } from "ws";
import { prisma } from "@repo/db/client";
import { verify, type JwtPayload } from "jsonwebtoken";
import type { Game, Question, User } from "./types";
import { generateQuestions } from "./utils";

const PORT = Number(process.env.PORT) || 8080;
const JWT_SECRET = process.env.JWT_SECRET || "supersecret";

const wss = new WebSocketServer({ port: PORT });
console.log(`WebSocket server started on port ${PORT}`);

const onlineUsers: Map<string, User> = new Map();
const games: Map<string, Game> = new Map();
const userQuestionProgress: Map<string, number> = new Map();
const allQuestions: Map<string, Question[]> = new Map();

type ExtendedWs = WebSocket & { userId?: string };

const broadcastOnlineUsers = () => {
  const userList = Array.from(onlineUsers.entries()).map(([id, u]) => [
    id,
    { id: u.id, name: u.name },
  ]);

  const message = JSON.stringify({
    type: "ONLINE_USERS",
    payload: {
      user: userList,
    },
  });

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
};

wss.on("connection", async (ws: ExtendedWs, req) => {
  const url = new URL(req.url ?? "", "http://localhost");
  const token =
    url.searchParams.get("token") ||
    req.url?.split("token=")[1]?.split("&")[0];

  if (!token) {
    ws.close();
    return;
  }

  let decoded: JwtPayload;
  try {
    decoded = verify(token, JWT_SECRET) as JwtPayload;
  } catch (e) {
    console.error("JWT verification failed:", e);
    ws.close();
    return;
  }

  let user;
  try {
    user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });
  } catch (err) {
    console.error("Error fetching user from database:", err);
    ws.close();
    return;
  }

  if (!user) {
    ws.close();
    return;
  }

  ws.userId = user.id;

  onlineUsers.set(user.id, {
    name: user.username,
    ws,
    id: user.id,
  });

  console.log(`User connected: ${user.username} (${user.id})`);
  broadcastOnlineUsers();

  ws.on("close", () => {
    if (ws.userId) {
      console.log(`User disconnected: ${ws.userId}`);
      onlineUsers.delete(ws.userId);

      // Clean up any pending games where this user was waiting
      for (const [gameId, game] of games.entries()) {
        if (game.adminId === ws.userId && game.status === "SEARCHING_FOR_PLAYER") {
          games.delete(gameId);
        }
      }

      broadcastOnlineUsers();
    }
  });

  ws.on("error", (err) => {
    console.error(`Socket error for ${ws.userId}:`, err);
  });

  ws.on("message", (event) => {
    let parsedData: any;
    try {
      parsedData = JSON.parse(event.toString());
    } catch {
      return;
    }

    if (parsedData.type === "PLAY_GAME") {
      let runningGame: Game | null = null;

      // Find an available game created by someone else
      for (const [gameId, game] of games.entries()) {
        if (game.status === "SEARCHING_FOR_PLAYER" && game.adminId !== user.id) {
          runningGame = game;
          break;
        }
      }

      // If no game waiting, check if user is already waiting
      if (!runningGame) {
        for (const game of games.values()) {
          if (game.status === "SEARCHING_FOR_PLAYER" && game.adminId === user.id) {
            game.members[0] = { id: user.id, name: user.username, ws };
            return;
          }
        }

        // Create a new match queue
        const gameId = crypto.randomUUID();
        games.set(gameId, {
          id: gameId,
          members: [
            {
              id: user.id,
              name: user.username,
              ws,
            },
          ],
          adminId: user.id,
          status: "SEARCHING_FOR_PLAYER",
          questions: [],
          answers: [],
        });

        // Broadcast GAME_REQUEST invitation to other online users
        wss.clients.forEach((wsAll) => {
          if (wsAll === ws) return;
          if (wsAll.readyState === WebSocket.OPEN) {
            wsAll.send(
              JSON.stringify({
                type: "GAME_REQUEST",
                payload: { gameId },
              }),
            );
          }
        });

        return;
      }

      // Match found!
      const currentGameFetched = games.get(runningGame.id)!;
      currentGameFetched.members.push({
        id: user.id,
        name: user.username,
        ws,
      });

      const questions = generateQuestions();
      currentGameFetched.questions = questions;
      allQuestions.set(runningGame.id, questions);
      currentGameFetched.status = "RUNNING";
      games.set(currentGameFetched.id, currentGameFetched);

      const firstQuestion = currentGameFetched.questions[0]!;

      // Initialize progress for all members
      for (const mem of currentGameFetched.members) {
        userQuestionProgress.set(`${runningGame.id}:${mem.id}`, 0);
        const opponent = currentGameFetched.members.find((m) => m.id !== mem.id);

        if (mem.ws.readyState === WebSocket.OPEN) {
          mem.ws.send(
            JSON.stringify({
              type: "QUESTION",
              payload: {
                gameId: runningGame.id,
                question: firstQuestion,
                opponent: opponent ? { id: opponent.id, name: opponent.name } : undefined,
              },
            }),
          );
        }
      }
    }

    if (parsedData.type === "SUBMIT_ANSWER") {
      const { gameId, questionId, answer } = parsedData.payload;

      const existingGame = games.get(gameId);
      if (!existingGame) {
        return;
      }

      const existingQuestion = existingGame.questions.find(
        (qs) => qs.id === questionId,
      );

      if (!existingQuestion) {
        return;
      }

      // Compare numeric answer
      if (Number(answer) !== existingQuestion.answer) {
        return;
      }

      const userKey = `${existingGame.id}:${user.id}`;
      const currentIndex = userQuestionProgress.get(userKey) ?? 0;
      const nextIndex = currentIndex + 1;
      userQuestionProgress.set(userKey, nextIndex);

      const storedQuestions = allQuestions.get(existingGame.id) || existingGame.questions;
      const nextQuestion = storedQuestions[nextIndex] ?? null;

      // Send next question to this user
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: "QUESTION",
            payload: {
              gameId: existingGame.id,
              question: nextQuestion,
            },
          }),
        );
      }

      // Broadcast progress update to opponent
      existingGame.members.forEach((mem) => {
        if (mem.id !== user.id && mem.ws.readyState === WebSocket.OPEN) {
          mem.ws.send(
            JSON.stringify({
              type: "OPPONENT_PROGRESS",
              payload: {
                gameId: existingGame.id,
                opponentSolved: nextIndex,
                opponentName: user.username,
              },
            }),
          );
        }
      });
    }
  });
});
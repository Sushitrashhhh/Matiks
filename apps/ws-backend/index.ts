import { WebSocketServer, WebSocket, type RawData } from "ws";
import { prisma } from "@repo/db/client";
import { verify, type JwtPayload } from "jsonwebtoken";
import { clientMessageSchema, type ServerMessage } from "@repo/common";
import { GameManager } from "./game-manager";
import { persistGame } from "./persistence";

const PORT = Number(process.env.PORT) || 8080;
const JWT_SECRET = process.env.JWT_SECRET ?? "";
const HEARTBEAT_INTERVAL_MS = 30_000;
const MAX_MESSAGE_BYTES = 4 * 1024;
const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

if (!JWT_SECRET) {
  console.error("JWT_SECRET is not set. Refusing to start the WebSocket server.");
  process.exit(1);
}

type Client = WebSocket & { userId?: string; isAlive?: boolean };

/** userId -> the single active socket for that user. */
const sockets = new Map<string, Client>();

const manager = new GameManager({
  send: (userId, message: ServerMessage) => {
    const ws = sockets.get(userId);
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
  },
  persist: persistGame,
});

const wss = new WebSocketServer({
  port: PORT,
  maxPayload: MAX_MESSAGE_BYTES,
  verifyClient: ({ origin }: { origin?: string }) =>
    ALLOWED_ORIGINS.length === 0 || !origin || ALLOWED_ORIGINS.includes(origin),
});

console.log(`WebSocket server listening on port ${PORT}`);

const authenticate = async (rawUrl: string | undefined) => {
  const url = new URL(rawUrl ?? "/", "http://localhost");
  const token = url.searchParams.get("token");
  if (!token) return null;

  try {
    const decoded = verify(token, JWT_SECRET) as JwtPayload & { userId?: string };
    if (!decoded.userId) return null;
    return await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, username: true },
    });
  } catch {
    return null;
  }
};

wss.on("connection", (ws: Client, req) => {
  ws.isAlive = true;
  ws.on("pong", () => {
    ws.isAlive = true;
  });
  ws.on("error", (err) => console.error(`Socket error for ${ws.userId ?? "anonymous"}:`, err));

  // Buffer messages that arrive while we are still authenticating.
  const queued: RawData[] = [];
  let ready = false;

  const handleRaw = (raw: RawData) => {
    if (!ws.userId) return;
    let json: unknown;
    try {
      json = JSON.parse(raw.toString());
    } catch {
      json = undefined;
    }
    const parsed = clientMessageSchema.safeParse(json);
    if (!parsed.success) {
      const error: ServerMessage = { type: "ERROR", payload: { message: "Invalid message." } };
      ws.send(JSON.stringify(error));
      return;
    }
    try {
      manager.handle(ws.userId, parsed.data);
    } catch (err) {
      console.error("Error handling message:", err);
    }
  };

  ws.on("message", (raw) => {
    if (ready) handleRaw(raw);
    else if (queued.length < 10) queued.push(raw);
  });

  ws.on("close", () => {
    if (!ws.userId) return;
    // Only drop the user if this is still their active socket (not replaced by a new tab).
    if (sockets.get(ws.userId) === ws) {
      sockets.delete(ws.userId);
      manager.removePlayer(ws.userId);
      console.log(`User disconnected: ${ws.userId}`);
    }
  });

  authenticate(req.url).then(
    (user) => {
      if (!user) {
        ws.close(4001, "Unauthorized");
        return;
      }
      if (ws.readyState !== WebSocket.OPEN) return;

      ws.userId = user.id;
      const previous = sockets.get(user.id);
      sockets.set(user.id, ws);
      if (previous && previous !== ws) {
        previous.close(4000, "Connected from another tab");
      }

      manager.addPlayer({ id: user.id, name: user.username });
      console.log(`User connected: ${user.username} (${user.id})`);

      ready = true;
      for (const raw of queued.splice(0)) handleRaw(raw);
    },
    (err) => {
      console.error("Authentication failed:", err);
      ws.close(1011, "Server error");
    },
  );
});

// Drop connections that stopped answering pings (e.g. closed laptop lids).
const heartbeat = setInterval(() => {
  for (const client of wss.clients as Set<Client>) {
    if (client.isAlive === false) {
      client.terminate();
      continue;
    }
    client.isAlive = false;
    client.ping();
  }
}, HEARTBEAT_INTERVAL_MS);

const shutdown = () => {
  console.log("Shutting down WebSocket server...");
  clearInterval(heartbeat);
  manager.dispose();
  wss.close();
  void prisma.$disconnect().finally(() => process.exit(0));
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

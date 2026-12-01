import { Router, type Request, type Response } from "express";
import { prisma, Prisma } from "@repo/db/client";
import { DEFAULT_RATING, loginSchema, registerSchema, zodErrorMessage } from "@repo/common";
import { hash, hashSync, compare } from "bcryptjs";
import { sign } from "jsonwebtoken";
import { authMiddleware } from "../auth.middleware";
import { JWT_SECRET } from "../lib/config";
import { rateLimit } from "../lib/rate-limit";

export const authRouter = Router();

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

// A valid bcrypt hash so login takes the same time whether or not the user exists.
const DUMMY_HASH = hashSync("matiks-timing-equalizer", 10);

const issueToken = (user: { id: string; email: string }) =>
  sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });

const publicUser = (user: { id: string; email: string; username: string }) => ({
  id: user.id,
  email: user.email,
  username: user.username,
});

const isUniqueViolation = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";

const usernameFromEmail = (email: string) =>
  (email.split("@")[0] ?? "")
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 20) || "duelist";

authRouter.post("/register", authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: zodErrorMessage({ error: parsed.error }) });
  }
  const { email, password } = parsed.data;

  try {
    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    const hashedPassword = await hash(password, 10);
    const base = usernameFromEmail(email);

    // Retry on username collisions (unique constraint) instead of racing a pre-check.
    for (let attempt = 0; attempt < 5; attempt++) {
      const username = attempt === 0 ? base : `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
      try {
        const user = await prisma.user.create({
          data: {
            email,
            username,
            password: hashedPassword,
            rating: { create: { rating: DEFAULT_RATING } },
          },
        });
        return res.status(201).json({
          message: "User created successfully",
          data: { token: issueToken(user), user: publicUser(user) },
        });
      } catch (err) {
        if (!isUniqueViolation(err)) throw err;
        const target = String((err as Prisma.PrismaClientKnownRequestError).meta?.target ?? "");
        if (target.includes("email")) {
          return res.status(409).json({ message: "An account with this email already exists" });
        }
      }
    }
    return res.status(500).json({ message: "Could not allocate a username, please try again" });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ message: "Registration failed" });
  }
});

const handleSignIn = async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: zodErrorMessage({ error: parsed.error }) });
  }
  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });

    // Same response for "no such user" and "wrong password" to avoid user enumeration.
    const valid = await compare(password, user?.password ?? DUMMY_HASH);
    if (!user || !valid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    return res.status(200).json({
      message: "Logged in successfully",
      data: { token: issueToken(user), user: publicUser(user) },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Login failed" });
  }
};

authRouter.post("/signin", authLimiter, handleSignIn);
authRouter.post("/login", authLimiter, handleSignIn);

const handleMe = async (req: Request, res: Response) => {
  const userId = req.userId!;
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        createdAt: true,
        rating: { select: { rating: true } },
      },
    });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const rating = user.rating?.rating ?? DEFAULT_RATING;

    const [grouped, higherRated, recent] = await Promise.all([
      prisma.gameMember.groupBy({
        by: ["status"],
        where: { userId },
        _count: { _all: true },
      }),
      prisma.userRating.count({ where: { rating: { gt: rating } } }),
      prisma.gameMember.findMany({
        where: { userId, game: { status: "ENDED" } },
        orderBy: { game: { startedAt: "desc" } },
        take: 5,
        select: {
          status: true,
          game: {
            select: {
              id: true,
              startedAt: true,
              gameMember: {
                where: { userId: { not: userId } },
                select: { user: { select: { username: true } } },
              },
            },
          },
        },
      }),
    ]);

    const count = (status: string) => grouped.find((g) => g.status === status)?._count._all ?? 0;
    const wins = count("WON");
    const losses = count("LOST");
    const draws = count("DRAW");

    return res.status(200).json({
      message: "User found",
      data: {
        id: user.id,
        email: user.email,
        username: user.username,
        createdAt: user.createdAt,
        rating,
        stats: {
          gamesPlayed: wins + losses + draws,
          wins,
          losses,
          draws,
          rank: higherRated + 1,
        },
        recentGames: recent.map((m) => ({
          gameId: m.game.id,
          playedAt: m.game.startedAt,
          result: m.status,
          opponent: m.game.gameMember[0]?.user.username ?? "Unknown",
        })),
      },
    });
  } catch (err) {
    console.error("/me error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

authRouter.get("/me", authMiddleware, handleMe);
authRouter.post("/me", authMiddleware, handleMe);

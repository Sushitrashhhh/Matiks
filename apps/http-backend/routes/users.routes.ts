import { Router } from "express";
import { prisma } from "@repo/db/client";

export const usersRouter = Router();

usersRouter.get("/leaderboard", async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  try {
    const rows = await prisma.userRating.findMany({
      orderBy: [{ rating: "desc" }, { userId: "asc" }],
      take: limit,
      select: { rating: true, user: { select: { id: true, username: true } } },
    });
    return res.json({
      message: "Leaderboard",
      data: rows.map((row, i) => ({
        rank: i + 1,
        id: row.user.id,
        username: row.user.username,
        rating: row.rating,
      })),
    });
  } catch (err) {
    console.error("Leaderboard error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

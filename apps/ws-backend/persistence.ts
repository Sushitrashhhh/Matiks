import { prisma } from "@repo/db/client";
import { DEFAULT_RATING } from "@repo/common";
import { computeElo } from "./elo";
import type { FinishedGame, RatingUpdate } from "./types";

/**
 * Save a finished game (questions, answers, members) and apply the Elo update,
 * all in one transaction. Returns the new rating for each player.
 */
export async function persistGame(game: FinishedGame): Promise<RatingUpdate> {
  const [a, b] = game.members;

  return prisma.$transaction(async (tx) => {
    const ratings = await tx.userRating.findMany({
      where: { userId: { in: [a.id, b.id] } },
    });
    const ratingOf = (userId: string) =>
      ratings.find((r) => r.userId === userId)?.rating ?? DEFAULT_RATING;

    const scoreA = game.winnerId === null ? 0.5 : game.winnerId === a.id ? 1 : 0;
    const elo = computeElo(ratingOf(a.id), ratingOf(b.id), scoreA);

    const memberStatus = (userId: string) =>
      game.winnerId === null ? "DRAW" : game.winnerId === userId ? "WON" : "LOST";

    await tx.game.create({
      data: {
        id: game.id,
        timelimit: Math.max(1, Math.round(game.durationMs / 60_000)),
        startedAt: game.startedAt,
        endedAt: game.endedAt,
        status: "ENDED",
        gameMember: {
          create: game.members.map((m) => ({ userId: m.id, status: memberStatus(m.id) })),
        },
        questions: {
          create: game.questions.map((q) => ({
            id: q.id,
            operation1: q.operation1,
            operation2: q.operation2,
            sign: q.sign,
            systemAnswer: q.answer,
          })),
        },
      },
    });

    if (game.answers.length > 0) {
      await tx.questionAnswer.createMany({
        data: game.answers.map((ans) => ({
          gameId: game.id,
          questionId: ans.questionId,
          userId: ans.userId,
          answer: ans.answer,
          createdAt: ans.createdAt,
        })),
      });
    }

    await Promise.all([
      tx.userRating.upsert({
        where: { userId: a.id },
        create: { userId: a.id, rating: elo.ratingA },
        update: { rating: elo.ratingA },
      }),
      tx.userRating.upsert({
        where: { userId: b.id },
        create: { userId: b.id, rating: elo.ratingB },
        update: { rating: elo.ratingB },
      }),
    ]);

    return {
      [a.id]: { rating: elo.ratingA, delta: elo.deltaA },
      [b.id]: { rating: elo.ratingB, delta: elo.deltaB },
    };
  });
}

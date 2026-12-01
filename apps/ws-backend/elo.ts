const K_FACTOR = 32;

/** Expected score of A against B (0..1). */
export const expectedScore = (ratingA: number, ratingB: number) =>
  1 / (1 + 10 ** ((ratingB - ratingA) / 400));

/**
 * Classic Elo update. `scoreA` is 1 for an A win, 0 for a loss, 0.5 for a draw.
 * Returns the new ratings for both players.
 */
export const computeElo = (ratingA: number, ratingB: number, scoreA: 0 | 0.5 | 1) => {
  const deltaA = Math.round(K_FACTOR * (scoreA - expectedScore(ratingA, ratingB)));
  return { ratingA: ratingA + deltaA, ratingB: ratingB - deltaA, deltaA, deltaB: -deltaA };
};

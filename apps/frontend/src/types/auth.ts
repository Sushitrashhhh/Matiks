export type RecentGame = {
  gameId: string;
  playedAt: string;
  result: "WON" | "LOST" | "DRAW" | "IN_GAME";
  opponent: string;
};

export type UserStats = {
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  rank: number;
};

export type AuthUser = {
  id: string;
  email: string;
  username: string;
  createdAt: string;
  rating: number;
  stats: UserStats;
  recentGames: RecentGame[];
};

export type LeaderboardEntry = {
  rank: number;
  id: string;
  username: string;
  rating: number;
};

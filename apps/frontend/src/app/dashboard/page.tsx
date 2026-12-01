"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GAME_DURATION_MS, QUESTIONS_PER_GAME } from "@repo/common";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { useGameSocket } from "@/context/GameSocketContext";
import { Button } from "@/components/ui/Button";
import { RankBadge } from "@/components/ui/Badge";
import { GameRequestBanner } from "@/components/GameRequestBanner";
import { OnlineUsersStrip } from "@/components/OnlineUsersList";
import { apiLeaderboard } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { LeaderboardEntry, RecentGame } from "@/types/auth";

const tierFor = (rating: number) => {
  if (rating >= 1800) return "GRANDMASTER";
  if (rating >= 1600) return "MASTER";
  if (rating >= 1400) return "EXPERT";
  if (rating >= 1200) return "AMATEUR";
  return "NOVICE";
};

const RESULT_STYLE: Record<RecentGame["result"], { label: string; className: string }> = {
  WON: { label: "WIN", className: "text-accent border-accent/40 bg-accent/10" },
  LOST: { label: "LOSS", className: "text-danger border-danger/40 bg-danger/10" },
  DRAW: { label: "DRAW", className: "text-gold border-gold/40 bg-gold/10" },
  IN_GAME: { label: "LIVE", className: "text-cyan border-cyan/40 bg-cyan/10" },
};

export default function DashboardPage() {
  const router = useRouter();
  const { user, status: authStatus } = useAuth();
  const {
    status,
    onlineUsers,
    gameRequests,
    searching,
    lastError,
    playGame,
    acceptGame,
    dismissGameRequest,
    cancelSearch,
    clearError,
  } = useGameSocket();

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[] | null>(null);
  const [leaderboardError, setLeaderboardError] = useState(false);

  useEffect(() => {
    if (authStatus === "unauthenticated") router.replace("/auth");
  }, [authStatus, router]);

  // Refresh the leaderboard whenever our rating changes (e.g. after a game).
  const rating = user?.rating;
  useEffect(() => {
    let cancelled = false;
    apiLeaderboard(10)
      .then((rows) => {
        if (!cancelled) {
          setLeaderboard(rows);
          setLeaderboardError(false);
        }
      })
      .catch(() => !cancelled && setLeaderboardError(true));
    return () => {
      cancelled = true;
    };
  }, [rating]);

  useEffect(() => {
    if (!lastError) return;
    const t = setTimeout(clearError, 4000);
    return () => clearTimeout(t);
  }, [lastError, clearError]);

  if (authStatus !== "authenticated" || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  const isConnected = status === "connected";
  const isQuickSearching = Boolean(searching && !searching.targetUserId);
  const challengedUser = searching?.targetUserId
    ? onlineUsers.find((u) => u.id === searching.targetUserId)
    : undefined;
  const { stats } = user;
  const winRate = stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-background text-foreground">
      <Navbar />
      <div className="matiks-laser-line w-full opacity-80" />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        {/* Incoming challenges */}
        {gameRequests.map((req) => (
          <GameRequestBanner
            key={req.gameId}
            fromName={req.from.name}
            direct={req.direct}
            onAccept={() => acceptGame(req.gameId)}
            onDismiss={() => dismissGameRequest(req.gameId)}
          />
        ))}

        {lastError && (
          <div
            role="alert"
            className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 font-mono text-xs text-danger"
          >
            {lastError}
          </div>
        )}

        {/* Hero */}
        <div className="flex flex-col justify-between gap-4 pt-2 md:flex-row md:items-end">
          <div>
            <h1 className="font-mono text-3xl font-black uppercase leading-none tracking-tight text-white sm:text-5xl">
              THINK FAST. <br />
              WIN LOUDER. <br />
              <span className="text-accent drop-shadow-[0_0_20px_var(--accent-glow)]">
                PLAY IT SMART.
              </span>
            </h1>
            <p className="mt-2 font-mono text-xs text-muted sm:text-sm">
              Brain games made fun, competitive, and social.
            </p>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-3.5 sm:self-start">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-2 font-mono font-bold text-accent">
              {user.username.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <span className="font-mono text-sm font-bold text-white">{user.username}</span>
              <div className="mt-1 flex items-center gap-2">
                <RankBadge rank={tierFor(user.rating)} />
                <span className="font-mono text-xs text-muted">{user.rating} ELO</span>
              </div>
            </div>
          </div>
        </div>

        {/* Online players */}
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  isConnected ? "animate-pulse bg-accent" : "bg-muted-2",
                )}
              />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
                ACTIVE DUELISTS ({onlineUsers.length})
              </h3>
            </div>
            {onlineUsers.length > 0 && (
              <span className="font-mono text-[11px] text-accent">TAP TO CHALLENGE</span>
            )}
          </div>

          <OnlineUsersStrip
            users={onlineUsers}
            onChallenge={isConnected ? (id) => playGame(id) : undefined}
            challengingId={searching?.targetUserId}
          />

          {challengedUser && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-border bg-surface-2 px-3 py-2">
              <span className="font-mono text-xs text-muted">
                Waiting for <span className="font-bold text-white">{challengedUser.name}</span> to
                accept…
              </span>
              <Button size="sm" variant="ghost" onClick={cancelSearch}>
                Cancel
              </Button>
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Quick match */}
          <div className="card-hover relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-surface p-6 sm:p-8 lg:col-span-2">
            <div className="pointer-events-none absolute top-0 right-0 p-8 opacity-10">
              <span className="font-mono text-9xl font-black text-accent">⚡</span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 font-mono text-xs font-bold text-accent">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      isQuickSearching
                        ? "animate-ping bg-orange"
                        : isConnected
                          ? "bg-accent"
                          : "bg-muted-2",
                    )}
                  />
                  {!isConnected
                    ? "CONNECTING…"
                    : isQuickSearching
                      ? "SEARCHING FOR OPPONENT..."
                      : "MATCHMAKING: READY"}
                </span>
                <span className="rounded-full border border-border bg-surface-2 px-2.5 py-1 font-mono text-[11px] text-muted">
                  RANKED 1v1
                </span>
              </div>

              <h2 className="mt-5 font-mono text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">
                MATH DUELS
              </h2>
              <p className="mt-2 max-w-lg font-mono text-sm leading-relaxed text-muted">
                Race head-to-head against another real player in a live arithmetic sprint. First
                to solve all {QUESTIONS_PER_GAME} wins — or whoever solved more when the clock runs
                out.
              </p>

              <div className="mt-6 grid max-w-md grid-cols-3 gap-3">
                <div className="rounded-xl border border-border bg-surface-2 p-3 text-center">
                  <p className="font-mono text-lg font-bold text-white">{QUESTIONS_PER_GAME}</p>
                  <p className="font-mono text-[10px] uppercase text-muted">Questions</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-2 p-3 text-center">
                  <p className="font-mono text-lg font-bold text-cyan">
                    {Math.round(GAME_DURATION_MS / 1000)}s
                  </p>
                  <p className="font-mono text-[10px] uppercase text-muted">Time limit</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-2 p-3 text-center">
                  <p className="font-mono text-lg font-bold text-accent">ELO</p>
                  <p className="font-mono text-[10px] uppercase text-muted">Rated</p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Button
                size="lg"
                variant="primary"
                onClick={() => playGame()}
                isLoading={isQuickSearching}
                disabled={!isConnected}
                className="px-8 py-4 text-sm font-black uppercase tracking-wider"
              >
                {isQuickSearching ? "FINDING MATCH..." : "PLAY QUICK MATCH ⚡"}
              </Button>

              {isQuickSearching && (
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={cancelSearch}
                  className="font-mono text-xs text-muted"
                >
                  Cancel Queue
                </Button>
              )}
            </div>
          </div>

          {/* Leaderboard */}
          <div className="flex flex-col rounded-3xl border border-border bg-surface p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-gold">
                LEADERBOARD
              </span>
              <span className="font-mono text-xs text-muted">Top 10</span>
            </div>

            {leaderboardError ? (
              <p className="py-6 text-center font-mono text-xs text-muted">
                Couldn&apos;t load the leaderboard.
              </p>
            ) : !leaderboard ? (
              <div className="flex justify-center py-6">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-gold border-t-transparent" />
              </div>
            ) : leaderboard.length === 0 ? (
              <p className="py-6 text-center font-mono text-xs text-muted">
                No ranked players yet. Be the first!
              </p>
            ) : (
              <ol className="space-y-1.5">
                {leaderboard.map((row) => (
                  <li
                    key={row.id}
                    className={cn(
                      "flex items-center justify-between rounded-xl border px-3 py-2 font-mono text-xs",
                      row.id === user.id
                        ? "border-accent/50 bg-accent/10"
                        : "border-border bg-surface-2",
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "w-5 text-right font-bold",
                          row.rank === 1 ? "text-gold" : "text-muted",
                        )}
                      >
                        {row.rank}
                      </span>
                      <span className="max-w-[140px] truncate font-bold text-white">
                        {row.username}
                      </span>
                    </span>
                    <span className="text-accent">{row.rating}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="rounded-3xl border border-border bg-surface p-6">
          <div className="mb-6">
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
              PERFORMANCE STATS
            </h3>
            <p className="font-mono text-xs text-muted">Your record across all ranked duels.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "GAMES", value: stats.gamesPlayed, hint: "Played" },
              { label: "WIN RATE", value: `${winRate}%`, hint: `${stats.wins}W ${stats.losses}L ${stats.draws}D` },
              { label: "RATING", value: user.rating, hint: tierFor(user.rating) },
              { label: "GLOBAL RANK", value: `#${stats.rank}`, hint: "Worldwide" },
            ].map((card) => (
              <div key={card.label} className="rounded-2xl border border-border bg-surface-2 p-4">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
                  {card.label}
                </span>
                <div className="mt-2 font-mono text-3xl font-black text-white">{card.value}</div>
                <span className="font-mono text-[11px] text-muted">{card.hint}</span>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <h4 className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-muted">
              RECENT DUELS
            </h4>
            {user.recentGames.length === 0 ? (
              <p className="font-mono text-xs text-muted-2">
                No duels yet — hit Quick Match to play your first.
              </p>
            ) : (
              <ul className="divide-y divide-border/60">
                {user.recentGames.map((g) => {
                  const style = RESULT_STYLE[g.result];
                  return (
                    <li key={g.gameId} className="flex items-center justify-between py-2.5">
                      <span className="font-mono text-xs text-white">vs {g.opponent}</span>
                      <span className="flex items-center gap-3">
                        <span className="font-mono text-[11px] text-muted-2">
                          {new Date(g.playedAt).toLocaleDateString()}
                        </span>
                        <span
                          className={cn(
                            "rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold",
                            style.className,
                          )}
                        >
                          {style.label}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

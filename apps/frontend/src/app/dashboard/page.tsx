"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { useGameSocket } from "@/context/GameSocketContext";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RankBadge } from "@/components/ui/Badge";
import { GameRequestBanner } from "@/components/GameRequestBanner";
import { OnlineUsersStrip, OnlineUsersList } from "@/components/OnlineUsersList";

export default function DashboardPage() {
  const router = useRouter();
  const { user, status: authStatus } = useAuth();
  const { onlineUsers, pendingGameRequest, isSearching, playGame, dismissGameRequest } =
    useGameSocket();

  const [activeCategory, setActiveCategory] = useState<"MATH" | "PUZZLE">("MATH");
  const [activeTimeframe, setActiveTimeframe] = useState<"7D" | "30D" | "90D" | "1Y">("30D");

  useEffect(() => {
    if (authStatus === "unauthenticated") {
      router.replace("/auth");
    }
  }, [authStatus, router]);

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground overflow-x-hidden select-none">
      <Navbar />

      {/* Matiks Signature Laser Line (Screenshots 1 & 2) */}
      <div className="w-full matiks-laser-line opacity-80" />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        {/* Incoming Duel Request Banner */}
        {pendingGameRequest && (
          <GameRequestBanner onAccept={playGame} onDismiss={dismissGameRequest} />
        )}

        {/* Top Hero / Tagline Header (Screenshot 1) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2">
          <div>
            <h1 className="font-mono text-3xl sm:text-5xl font-black uppercase tracking-tight text-white leading-none">
              THINK FAST. <br />
              WIN LOUDER. <br />
              <span className="text-accent drop-shadow-[0_0_20px_var(--accent-glow)]">
                PLAY IT SMART.
              </span>
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-muted font-mono">
              Brain games made fun, competitive, and social.
            </p>
          </div>

          {/* User Rank Card from Screenshot 3 */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-3.5 sm:self-start">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-2 border border-border font-mono font-bold text-accent">
              {(user?.username || "U").slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-white">
                  {user?.username ?? "Duelist"}
                </span>
                <span className="text-xs">🇮🇳</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <RankBadge rank="AMATEUR" />
                <span className="font-mono text-xs text-muted">
                  {user?.rating?.rating ?? 1200} ELO
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Online Players Strip (Screenshot 1 Carousel) */}
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
                ACTIVE DUELISTS ({onlineUsers.length})
              </h3>
            </div>
            <span className="text-[11px] font-mono text-accent">TAP TO CHALLENGE</span>
          </div>

          <OnlineUsersStrip users={onlineUsers} onChallenge={playGame} />
        </div>

        {/* Category Filter Pills (Screenshot 1) */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveCategory("MATH")}
            className={`rounded-xl px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeCategory === "MATH"
                ? "bg-accent text-black shadow-[0_0_16px_var(--accent-glow)]"
                : "bg-surface border border-border text-muted hover:text-white"
            }`}
          >
            ⚡ MATH DUELS
          </button>
          <button
            onClick={() => setActiveCategory("PUZZLE")}
            className={`rounded-xl px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeCategory === "PUZZLE"
                ? "bg-purple text-white shadow-[0_0_16px_var(--purple-glow)]"
                : "bg-surface border border-border text-muted hover:text-white"
            }`}
          >
            🧩 PUZZLE ARENA
          </button>
        </div>

        {/* Main Grid: Duel Modes & Matchmaking */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main 1v1 Arena Card (Screenshots 1 & 2) */}
          <div className="lg:col-span-2 flex flex-col justify-between rounded-3xl border border-border bg-surface p-6 sm:p-8 card-hover relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <span className="font-mono font-black text-9xl text-accent">⚡</span>
            </div>

            <div>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 font-mono text-xs font-bold text-accent">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isSearching ? "bg-orange animate-ping" : "bg-accent"
                    }`}
                  />
                  {isSearching ? "SEARCHING FOR OPPONENT..." : "MATCHMAKING: READY"}
                </span>
                <span className="rounded-full bg-surface-2 border border-border px-2.5 py-1 text-[11px] font-mono text-muted">
                  RANKED 1v1
                </span>
              </div>

              <h2 className="mt-5 font-mono text-3xl sm:text-4xl font-black uppercase tracking-tight text-white">
                CROSS MATH DUELS
              </h2>
              <p className="mt-2 text-sm text-muted font-mono leading-relaxed max-w-lg">
                Race head-to-head against another real player in a live arithmetic sprint.
                Solve 6 rapid calculations accurately. The fastest mind claims victory.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3 max-w-md">
                <div className="rounded-xl border border-border bg-surface-2 p-3 text-center">
                  <p className="font-mono text-lg font-bold text-white">6</p>
                  <p className="text-[10px] font-mono text-muted uppercase">Questions</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-2 p-3 text-center">
                  <p className="font-mono text-lg font-bold text-cyan">&lt; 1s</p>
                  <p className="text-[10px] font-mono text-muted uppercase">Latency</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-2 p-3 text-center">
                  <p className="font-mono text-lg font-bold text-accent">ELO</p>
                  <p className="text-[10px] font-mono text-muted uppercase">Rating Gain</p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Button
                size="lg"
                variant="primary"
                onClick={playGame}
                isLoading={isSearching}
                className="text-sm font-black uppercase tracking-wider py-4 px-8"
              >
                {isSearching ? "FINDING MATCH..." : "PLAY QUICK MATCH ⚡"}
              </Button>

              {isSearching && (
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => router.refresh()}
                  className="text-xs font-mono text-muted"
                >
                  Cancel Queue
                </Button>
              )}
            </div>
          </div>

          {/* Daily Challenges Card (Screenshot 5) */}
          <div className="rounded-3xl border border-border bg-surface p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-purple">
                  DAILY CHALLENGES
                </span>
                <span className="text-xs font-mono text-muted">1/3 Done</span>
              </div>

              {/* Progress Milestones (Screenshot 5) */}
              <div className="flex items-center justify-between my-4 px-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-purple text-xs font-bold text-white shadow-[0_0_10px_var(--purple-glow)]">
                  ✓
                </div>
                <div className="flex-1 h-1 bg-purple mx-2 rounded-full" />
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 border border-purple text-xs font-bold text-purple">
                  2
                </div>
                <div className="flex-1 h-1 bg-border mx-2 rounded-full" />
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 border border-border text-xs font-bold text-muted">
                  3
                </div>
              </div>

              <div className="space-y-3 mt-6">
                <div className="rounded-xl border border-border bg-surface-2 p-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-mono text-xs font-bold text-white uppercase">
                      MATH MAZE
                    </p>
                    <p className="text-[10px] font-mono text-muted">AVG TIME: 01:00.87</p>
                  </div>
                  <span className="text-xs font-mono text-accent font-bold">PLAY &gt;</span>
                </div>

                <div className="rounded-xl border border-border bg-surface-2 p-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-mono text-xs font-bold text-white uppercase">
                      CROSS-MATH
                    </p>
                    <p className="text-[10px] font-mono text-muted">AVG TIME: 00:47.10</p>
                  </div>
                  <span className="text-xs font-mono text-accent font-bold">PLAY &gt;</span>
                </div>
              </div>
            </div>

            <p className="mt-4 text-center text-[10px] font-mono text-muted-2">
              Solve daily puzzles to earn extra XP and gems.
            </p>
          </div>
        </div>

        {/* Stats Row (Screenshot 3: "TRACK PROGRESS") */}
        <div className="rounded-3xl border border-border bg-surface p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
                PERFORMANCE STATS
              </h3>
              <p className="text-xs font-mono text-muted">
                Track how your rating and ranking evolve over time and games!
              </p>
            </div>

            {/* Timeframe pills (Screenshot 3) */}
            <div className="flex items-center gap-1.5 rounded-xl border border-border bg-surface-2 p-1">
              {(["7D", "30D", "90D", "1Y"] as const).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setActiveTimeframe(tf)}
                  className={`rounded-lg px-3 py-1 font-mono text-xs font-bold transition cursor-pointer ${
                    activeTimeframe === tf
                      ? "bg-accent/20 border border-accent text-accent"
                      : "text-muted hover:text-white"
                  }`}
                >
                  {tf === "7D" ? "7 Days" : tf === "30D" ? "30 Days" : tf === "90D" ? "90 Days" : "1 Year"}
                </button>
              ))}
            </div>
          </div>

          {/* Metric cards with green arrows (Screenshot 3) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-border bg-surface-2 p-4">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
                GAMES
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-black text-white">34</span>
                <span className="font-mono text-xs text-muted">Completed</span>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface-2 p-4">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
                RATING
              </span>
              <div className="mt-2 flex items-baseline gap-2 font-mono">
                <span className="text-3xl font-black text-white">
                  {user?.rating?.rating ?? 1230}
                </span>
                <span className="text-sm font-bold text-accent flex items-center">
                  123 ↑
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface-2 p-4">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
                GLOBAL RANKING
              </span>
              <div className="mt-2 flex items-baseline gap-2 font-mono">
                <span className="text-3xl font-black text-white">#45</span>
                <span className="text-sm font-bold text-accent flex items-center">
                  45 ↑
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

"use client";

import Link from "next/link";
import { Button } from "./ui/Button";

export function VictoryView({
  score,
  opponentScore = 0,
  opponentName = "Opponent",
  rating = 1637,
  ratingDelta = 5,
  xp = 3209,
  xpDelta = 10,
  onRematch,
  onNewGame,
}: {
  score: number;
  opponentScore?: number;
  opponentName?: string;
  rating?: number;
  ratingDelta?: number;
  xp?: number;
  xpDelta?: number;
  onRematch: () => void;
  onNewGame: () => void;
}) {
  return (
    <div className="animate-fade-in flex w-full max-w-md flex-col items-center justify-between min-h-[640px] rounded-3xl border border-border bg-[#101217] p-6 shadow-2xl relative overflow-hidden select-none">
      {/* Subtle top laser line */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-cyan to-transparent" />

      {/* Top action icons */}
      <div className="flex w-full items-center justify-between">
        <Link
          href="/dashboard"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-2 border border-border text-white hover:border-accent hover:text-accent transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-5 w-5"
          >
            <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
            <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z" />
          </svg>
        </Link>

        <button
          type="button"
          onClick={() => {
            if (navigator.share) {
              navigator.share({ title: "Matiks Duel", text: `I just won a math duel on Matiks!` });
            }
          }}
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-2 border border-border text-white hover:border-cyan hover:text-cyan transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-5 w-5"
          >
            <path
              fillRule="evenodd"
              d="M15.75 4.5a3 3 0 11.825 2.066l-8.421 4.679a3.002 3.002 0 010 1.51l8.421 4.679a3 3 0 11-.729 1.31l-8.421-4.678a3 3 0 110-4.132l8.421-4.679a3 3 0 01-.096-.755z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      {/* Main VICTORY title with chromatic cyan-green glow from Screenshot 4 */}
      <div className="flex flex-col items-center my-6">
        <h1
          className="font-mono text-5xl sm:text-6xl font-black uppercase tracking-widest text-cyan animate-victory"
          style={{ letterSpacing: "0.15em" }}
        >
          VICTORY
        </h1>

        {/* Big Score Display (Screenshot 4) */}
        <div className="flex items-center gap-6 mt-8 font-mono font-black">
          <span className="text-7xl sm:text-8xl text-white drop-shadow-[0_0_24px_rgba(59,246,123,0.5)]">
            {score}
          </span>
          <span className="text-4xl text-muted-2">-</span>
          <span className="text-7xl sm:text-8xl text-muted-2">
            {opponentScore}
          </span>
        </div>

        {/* Opponent Rating Change */}
        <div className="flex items-center gap-2 mt-4 text-xs font-mono">
          <span className="text-muted">{opponentName}</span>
          <span className="text-danger flex items-center font-bold">
            ▼ -5
          </span>
        </div>
      </div>

      {/* Rating & XP Cards (Screenshot 4) */}
      <div className="grid grid-cols-2 gap-3 w-full my-4">
        {/* Rating card */}
        <div className="flex flex-col items-center justify-center rounded-2xl bg-surface-2 border border-border p-4">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">
            RATING
          </span>
          <div className="flex items-center gap-2 mt-2 font-mono font-bold">
            <span className="text-accent text-sm">►►</span>
            <span className="text-xl text-white">{rating}</span>
            <span className="text-accent text-sm">+{ratingDelta}</span>
          </div>
        </div>

        {/* Total XP card */}
        <div className="flex flex-col items-center justify-center rounded-2xl bg-surface-2 border border-border p-4">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">
            TOTAL XP
          </span>
          <div className="flex items-center gap-2 mt-2 font-mono font-bold">
            <span className="text-cyan text-sm">💎</span>
            <span className="text-xl text-white">{xp}</span>
            <span className="text-cyan text-sm">+{xpDelta}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons (Screenshot 4) */}
      <div className="w-full flex flex-col gap-3 mt-4">
        <div className="grid grid-cols-2 gap-3 w-full">
          <Button
            variant="secondary"
            size="lg"
            onClick={onRematch}
            className="w-full text-xs font-bold tracking-wider"
          >
            REMATCH
          </Button>

          <Button
            variant="outline-neon"
            size="lg"
            onClick={onNewGame}
            className="w-full text-xs font-bold tracking-wider"
          >
            NEW GAME
          </Button>
        </div>

        <button
          type="button"
          onClick={onNewGame}
          className="w-full py-3 rounded-xl bg-surface-2/60 border border-border/80 text-[11px] font-mono font-bold uppercase tracking-widest text-muted hover:text-white transition-colors"
        >
          SWIPE UP FOR GAME ANALYSIS
        </button>
      </div>
    </div>
  );
}

"use client";

import { Button } from "./ui/Button";
import { cn } from "@/lib/cn";
import type { GameEndReason, GameResult } from "@/types/ws";

const TITLES: Record<GameResult, { text: string; className: string }> = {
  WIN: { text: "VICTORY", className: "text-cyan animate-victory" },
  LOSS: { text: "DEFEAT", className: "text-danger" },
  DRAW: { text: "DRAW", className: "text-gold" },
};

const REASONS: Record<GameEndReason, Record<GameResult, string>> = {
  COMPLETED: {
    WIN: "You solved every question first.",
    LOSS: "Your opponent finished first.",
    DRAW: "Dead heat!",
  },
  TIMEOUT: {
    WIN: "Time's up — you solved more.",
    LOSS: "Time's up — your opponent solved more.",
    DRAW: "Time's up — scores are level.",
  },
  FORFEIT: {
    WIN: "Your opponent left the duel.",
    LOSS: "You left the duel.",
    DRAW: "The duel was abandoned.",
  },
};

export function VictoryView({
  result,
  reason,
  score,
  opponentScore,
  opponentName,
  rating,
  ratingDelta,
  isSearching,
  onRematch,
  onNewGame,
  onHome,
}: {
  result: GameResult;
  reason: GameEndReason;
  score: number;
  opponentScore: number;
  opponentName: string;
  rating: number | null;
  ratingDelta: number | null;
  isSearching: boolean;
  onRematch: () => void;
  onNewGame: () => void;
  onHome: () => void;
}) {
  const title = TITLES[result];
  const deltaText =
    ratingDelta === null ? "" : ratingDelta >= 0 ? `+${ratingDelta}` : `${ratingDelta}`;

  const share = async () => {
    const text =
      result === "WIN"
        ? `I just beat ${opponentName} ${score}-${opponentScore} in a Matiks math duel! ⚡`
        : `I just played a Matiks math duel against ${opponentName} (${score}-${opponentScore}). ⚡`;
    try {
      if (navigator.share) await navigator.share({ title: "Matiks Duel", text });
      else await navigator.clipboard.writeText(text);
    } catch {
      // User cancelled the share sheet.
    }
  };

  return (
    <div className="animate-fade-in-up relative flex w-full max-w-md flex-col items-center justify-between overflow-hidden rounded-3xl border border-border bg-[#101217] p-6 shadow-2xl select-none">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-cyan to-transparent" />

      <div className="flex w-full items-center justify-between">
        <button
          type="button"
          onClick={onHome}
          aria-label="Back to dashboard"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-border bg-surface-2 text-white transition-colors hover:border-accent hover:text-accent"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden>
            <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
            <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z" />
          </svg>
        </button>

        <button
          type="button"
          onClick={share}
          aria-label="Share result"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-border bg-surface-2 text-white transition-colors hover:border-cyan hover:text-cyan"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden>
            <path
              fillRule="evenodd"
              d="M15.75 4.5a3 3 0 11.825 2.066l-8.421 4.679a3.002 3.002 0 010 1.51l8.421 4.679a3 3 0 11-.729 1.31l-8.421-4.678a3 3 0 110-4.132l8.421-4.679a3 3 0 01-.096-.755z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      <div className="my-6 flex flex-col items-center">
        <h1
          className={cn(
            "font-mono text-5xl font-black uppercase sm:text-6xl",
            title.className,
          )}
          style={{ letterSpacing: "0.15em" }}
        >
          {title.text}
        </h1>
        <p className="mt-2 font-mono text-xs text-muted">{REASONS[reason][result]}</p>

        <div className="mt-8 flex items-center gap-6 font-mono font-black">
          <span
            className={cn(
              "text-7xl sm:text-8xl",
              result === "LOSS"
                ? "text-muted-2"
                : "text-white drop-shadow-[0_0_24px_rgba(59,246,123,0.5)]",
            )}
          >
            {score}
          </span>
          <span className="text-4xl text-muted-2">-</span>
          <span
            className={cn(
              "text-7xl sm:text-8xl",
              result === "LOSS" ? "text-white" : "text-muted-2",
            )}
          >
            {opponentScore}
          </span>
        </div>
        <p className="mt-3 font-mono text-xs text-muted">vs {opponentName}</p>
      </div>

      <div className="my-4 w-full">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface-2 p-4">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
            RATING
          </span>
          <div className="mt-2 flex items-center gap-2 font-mono font-bold">
            <span className="text-xl text-white">{rating ?? "—"}</span>
            {deltaText && (
              <span
                className={cn(
                  "text-sm",
                  ratingDelta! > 0 ? "text-accent" : ratingDelta! < 0 ? "text-danger" : "text-muted",
                )}
              >
                {deltaText}
              </span>
            )}
          </div>
          {ratingDelta === null && (
            <span className="mt-1 font-mono text-[10px] text-muted-2">
              Rating update unavailable
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 grid w-full grid-cols-2 gap-3">
        <Button
          variant="secondary"
          size="lg"
          onClick={onRematch}
          disabled={isSearching}
          className="w-full text-xs font-bold tracking-wider"
        >
          REMATCH
        </Button>
        <Button
          variant="outline-neon"
          size="lg"
          onClick={onNewGame}
          isLoading={isSearching}
          className="w-full text-xs font-bold tracking-wider"
        >
          {isSearching ? "SEARCHING…" : "NEW GAME"}
        </Button>
      </div>
    </div>
  );
}

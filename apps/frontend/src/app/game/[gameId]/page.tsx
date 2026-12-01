"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { WRONG_ANSWER_COOLDOWN_MS } from "@repo/common";
import { useAuth } from "@/context/AuthContext";
import { useGameSocket } from "@/context/GameSocketContext";
import { Navbar } from "@/components/Navbar";
import { Avatar } from "@/components/ui/Avatar";
import { QuestionCard } from "@/components/QuestionCard";
import { Keypad } from "@/components/Keypad";
import { VictoryView } from "@/components/VictoryView";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

const MAX_ANSWER_LENGTH = 6;

function useCountdown(endsAt: number | undefined, stopped: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt || stopped) return;
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [endsAt, stopped]);
  return endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
}

export default function GamePage() {
  const { gameId } = useParams<{ gameId: string }>();
  const router = useRouter();
  const { user, status: authStatus } = useAuth();
  const { status, game, gameOver, submitAnswer, playGame, leaveGame, resetGame, searching } =
    useGameSocket();

  const [answer, setAnswer] = useState("");
  const [shake, setShake] = useState(false);
  const [flashCorrect, setFlashCorrect] = useState(false);
  const [coolingDown, setCoolingDown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isThisGame = game?.gameId === gameId;
  const over = gameOver?.gameId === gameId ? gameOver : null;
  const secondsLeft = useCountdown(isThisGame ? game.endsAt : undefined, Boolean(over));

  useEffect(() => {
    if (authStatus === "unauthenticated") router.replace("/auth");
  }, [authStatus, router]);

  // React to the server's verdict on our last answer.
  const lastResultAt = isThisGame ? game.lastResult?.at : undefined;
  const lastCorrect = isThisGame ? game.lastResult?.correct : undefined;
  useEffect(() => {
    if (lastResultAt === undefined) return;
    setAnswer("");
    if (lastCorrect) {
      setFlashCorrect(true);
      const t = setTimeout(() => setFlashCorrect(false), 400);
      return () => clearTimeout(t);
    }
    setShake(true);
    setCoolingDown(true);
    const t1 = setTimeout(() => setShake(false), 350);
    const t2 = setTimeout(() => setCoolingDown(false), WRONG_ANSWER_COOLDOWN_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [lastResultAt, lastCorrect]);

  const questionId = isThisGame ? game.question?.id : undefined;
  useEffect(() => {
    if (questionId) inputRef.current?.focus();
  }, [questionId]);

  const handleSubmit = useCallback(
    (e?: FormEvent) => {
      e?.preventDefault();
      const trimmed = answer.trim();
      if (!questionId || coolingDown || trimmed === "" || trimmed === "-") return;
      const value = Number(trimmed);
      if (!Number.isInteger(value)) return;
      submitAnswer(value);
    },
    [answer, coolingDown, questionId, submitAnswer],
  );

  const handleDigit = (digit: string) =>
    setAnswer((prev) => (prev.replace("-", "").length >= MAX_ANSWER_LENGTH ? prev : prev + digit));
  const handleBackspace = () => setAnswer((prev) => prev.slice(0, -1));
  const handleNegative = () =>
    setAnswer((prev) => (prev.startsWith("-") ? prev.slice(1) : "-" + prev));

  const handleLeave = () => {
    if (!over && !window.confirm("Leave the duel? This counts as a forfeit.")) return;
    leaveGame();
    resetGame();
    router.push("/dashboard");
  };

  // ---------------------------------------------------------------------------

  if (!isThisGame && !over) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
          {status === "connecting" || authStatus === "loading" ? (
            <>
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
              <p className="font-mono text-xs text-muted">Reconnecting to the arena…</p>
            </>
          ) : (
            <>
              <p className="font-mono text-sm font-bold uppercase text-white">Duel not found</p>
              <p className="font-mono text-xs text-muted">
                This game has ended or you aren&apos;t part of it.
              </p>
              <Link href="/dashboard">
                <Button variant="primary">Back to dashboard</Button>
              </Link>
            </>
          )}
        </main>
      </div>
    );
  }

  const opponentName = over?.opponentName ?? game?.opponent.name ?? "Opponent";
  const total = game?.totalQuestions ?? 0;
  const solved = game?.solved ?? 0;
  const opponentSolved = game?.opponentSolved ?? 0;
  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const seconds = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-background text-foreground select-none">
      <Navbar />
      <div className="matiks-laser-line my-1 w-full opacity-70" />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-between px-4 py-4 sm:py-6">
        {over ? (
          <VictoryView
            result={over.result}
            reason={over.reason}
            score={over.yourScore}
            opponentScore={over.opponentScore}
            opponentName={opponentName}
            rating={over.rating ?? user?.rating ?? null}
            ratingDelta={over.ratingDelta}
            isSearching={Boolean(searching)}
            onRematch={() => playGame(game?.opponent.id)}
            onNewGame={() => playGame()}
            onHome={() => {
              resetGame();
              router.push("/dashboard");
            }}
          />
        ) : (
          <div className="flex w-full flex-1 flex-col items-center justify-between gap-6">
            {/* Scoreboard */}
            <div className="w-full rounded-2xl border border-border bg-surface px-4 py-3 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Avatar name={user?.username ?? "You"} className="h-9 w-9 text-[10px]" />
                  <div className="text-left">
                    <p className="font-mono text-xs font-bold text-white">You</p>
                    <span className="inline-flex items-center justify-center rounded-md bg-accent/20 px-2 py-0.5 font-mono text-[11px] font-black text-accent">
                      {solved}/{total}
                    </span>
                  </div>
                </div>

                <div
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 font-mono text-sm font-bold",
                    secondsLeft <= 10 ? "text-danger" : "text-cyan",
                  )}
                  aria-label={`${secondsLeft} seconds left`}
                >
                  <span
                    className={cn(
                      "h-2 w-2 animate-pulse rounded-full",
                      secondsLeft <= 10 ? "bg-danger" : "bg-cyan",
                    )}
                  />
                  <span>
                    {minutes}:{seconds}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="text-right">
                    <p className="max-w-[90px] truncate font-mono text-xs font-bold text-muted">
                      {opponentName}
                    </p>
                    <span className="inline-flex items-center justify-center rounded-md bg-surface-3 px-2 py-0.5 font-mono text-[11px] font-black text-muted">
                      {opponentSolved}/{total}
                    </span>
                  </div>
                  <Avatar
                    name={opponentName}
                    className="h-9 w-9 border-border-2 text-[10px]"
                    ring={false}
                  />
                </div>
              </div>

              {/* Progress bars */}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-300"
                    style={{ width: `${total ? (solved / total) * 100 : 0}%` }}
                  />
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div
                    className="ml-auto h-full rounded-full bg-muted transition-all duration-300"
                    style={{ width: `${total ? (opponentSolved / total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {status !== "connected" && (
              <p className="font-mono text-xs text-orange">
                Connection lost — reconnecting. You have a few seconds before it counts as a
                forfeit.
              </p>
            )}

            {/* Question */}
            <div
              className={cn(
                "w-full rounded-3xl border bg-surface p-8 transition-all duration-200 sm:p-12",
                flashCorrect
                  ? "border-accent shadow-[0_0_40px_rgba(59,246,123,0.5)]"
                  : "border-border shadow-xl",
              )}
            >
              {game?.question ? (
                <div className="flex flex-col items-center gap-6">
                  <QuestionCard question={game.question} shake={shake} />

                  <form onSubmit={handleSubmit} className="flex w-full max-w-xs gap-2">
                    <input
                      ref={inputRef}
                      autoFocus
                      type="text"
                      inputMode="numeric"
                      pattern="-?[0-9]*"
                      autoComplete="off"
                      aria-label="Your answer"
                      value={answer}
                      onChange={(e) => {
                        const next = e.target.value;
                        if (/^-?\d{0,6}$/.test(next)) setAnswer(next);
                      }}
                      placeholder="Enter Answer"
                      className="w-full rounded-2xl border border-border-2 bg-surface-2 px-5 py-3.5 text-center font-mono text-2xl font-black text-white outline-none transition placeholder:text-muted/40 focus:border-accent focus:shadow-[0_0_18px_rgba(59,246,123,0.3)]"
                    />
                    <button
                      type="submit"
                      disabled={coolingDown}
                      aria-label="Submit answer"
                      className="cursor-pointer rounded-2xl bg-accent px-5 font-mono text-xl font-bold text-black shadow-[0_0_16px_var(--accent-glow)] transition hover:bg-accent-hover disabled:opacity-40"
                    >
                      ↵
                    </button>
                  </form>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                  <p className="font-mono text-xs text-muted">
                    {solved >= total && total > 0
                      ? "All done! Waiting for the result…"
                      : "Awaiting next question…"}
                  </p>
                </div>
              )}
            </div>

            <div className="w-full">
              <Keypad
                onDigit={handleDigit}
                onBackspace={handleBackspace}
                onNegative={handleNegative}
                onSubmit={() => handleSubmit()}
                disabled={!game?.question || coolingDown}
              />
            </div>

            <button
              type="button"
              onClick={handleLeave}
              className="cursor-pointer font-mono text-[11px] uppercase tracking-widest text-muted-2 transition-colors hover:text-danger"
            >
              Forfeit &amp; leave
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useGameSocket } from "@/context/GameSocketContext";
import { Navbar } from "@/components/Navbar";
import { Avatar } from "@/components/ui/Avatar";
import { QuestionCard } from "@/components/QuestionCard";
import { Keypad } from "@/components/Keypad";
import { VictoryView } from "@/components/VictoryView";

export default function GamePage() {
  const { gameId } = useParams<{ gameId: string }>();
  const router = useRouter();
  const { user, status: authStatus } = useAuth();
  const { currentQuestion, submitAnswer, playGame, opponent, opponentSolved, resetGame } =
    useGameSocket();

  const [answer, setAnswer] = useState("");
  const [solved, setSolved] = useState(0);
  const [shake, setShake] = useState(false);
  const [flashCorrect, setFlashCorrect] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(0);
  const lastQuestionId = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (authStatus === "unauthenticated") {
      router.replace("/auth");
    }
  }, [authStatus, router]);

  useEffect(() => {
    if (isGameOver) return;
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startedAt, isGameOver]);

  useEffect(() => {
    if (currentQuestion) {
      if (!currentQuestion.question) {
        // Questions completed!
        setIsGameOver(true);
        return;
      }
      if (currentQuestion.question.id !== lastQuestionId.current) {
        if (lastQuestionId.current !== null) {
          setSolved((s) => s + 1);
          setFlashCorrect(true);
          setTimeout(() => setFlashCorrect(false), 500);
        }
        lastQuestionId.current = currentQuestion.question.id;
        setAnswer("");
        setTimeout(() => inputRef.current?.focus(), 80);
      }
    }
  }, [currentQuestion]);

  const handleSubmit = useCallback(
    (e?: FormEvent) => {
      if (e) e.preventDefault();
      if (!currentQuestion || !currentQuestion.question || answer.trim() === "") return;

      const numericAnswer = Number(answer.trim());
      if (isNaN(numericAnswer)) return;

      submitAnswer(gameId, currentQuestion.question.id, numericAnswer);

      if (numericAnswer === currentQuestion.question.answer) {
        setFlashCorrect(true);
        setTimeout(() => setFlashCorrect(false), 400);
        // If it was the 6th question, player finished!
        if (solved >= 5) {
          setTimeout(() => setIsGameOver(true), 600);
        }
      } else {
        setShake(true);
        setTimeout(() => setShake(false), 350);
        setAnswer("");
        setTimeout(() => inputRef.current?.focus(), 50);
      }
    },
    [answer, currentQuestion, gameId, submitAnswer, solved],
  );

  const handleDigit = (digit: string) => {
    setAnswer((prev) => {
      if (prev.length >= 8) return prev;
      return prev + digit;
    });
  };

  const handleBackspace = () => {
    setAnswer((prev) => prev.slice(0, -1));
  };

  const handleNegative = () => {
    setAnswer((prev) => (prev.startsWith("-") ? prev.slice(1) : "-" + prev));
  };

  const minutes = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const seconds = String(elapsed % 60).padStart(2, "0");
  const opponentDisplayName = opponent?.name ?? "Opponent";

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground overflow-x-hidden select-none">
      <Navbar />

      {/* Matiks Neon Laser line running across background (Screenshot 1 & 2) */}
      <div className="w-full matiks-laser-line my-1 opacity-70" />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-between px-4 py-4 sm:py-6">
        {isGameOver ? (
          <VictoryView
            score={Math.max(solved, 1) * 18}
            opponentScore={opponentSolved * 18}
            opponentName={opponentDisplayName}
            rating={user?.rating?.rating ? user.rating.rating + 5 : 1637}
            ratingDelta={5}
            xp={3209}
            xpDelta={10}
            onRematch={() => {
              setIsGameOver(false);
              setSolved(0);
              playGame();
            }}
            onNewGame={() => {
              resetGame();
              router.push("/dashboard");
            }}
          />
        ) : (
          <div className="flex w-full flex-1 flex-col items-center justify-between gap-6">
            {/* Top PVP Bar (Exact layout from Screenshot 2: "SHARP DUELS") */}
            <div className="flex w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 shadow-lg">
              {/* Player 1 (You) */}
              <div className="flex items-center gap-2.5">
                <Avatar name={user?.username ?? "You"} className="h-9 w-9 text-[10px]" />
                <div className="text-left">
                  <p className="text-xs font-mono font-bold text-white">You</p>
                  <span className="inline-flex items-center justify-center rounded-md bg-accent/20 px-2 py-0.5 text-[11px] font-mono font-black text-accent">
                    {solved}
                  </span>
                </div>
              </div>

              {/* Timer in middle */}
              <div className="flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 font-mono text-sm font-bold text-cyan">
                <span className="h-2 w-2 rounded-full bg-cyan animate-pulse" />
                <span>
                  {minutes}:{seconds}
                </span>
              </div>

              {/* Player 2 (Opponent) */}
              <div className="flex items-center gap-2.5">
                <div className="text-right">
                  <p className="text-xs font-mono font-bold text-muted truncate max-w-[90px]">
                    {opponentDisplayName}
                  </p>
                  <span className="inline-flex items-center justify-center rounded-md bg-surface-3 px-2 py-0.5 text-[11px] font-mono font-black text-muted">
                    {opponentSolved}
                  </span>
                </div>
                <Avatar name={opponentDisplayName} className="h-9 w-9 text-[10px] border-border-2" ring={false} />
              </div>
            </div>

            {/* Question Card Container */}
            <div
              className={`w-full rounded-3xl border bg-surface p-8 sm:p-12 transition-all duration-200 ${
                flashCorrect
                  ? "border-accent shadow-[0_0_40px_rgba(59,246,123,0.5)]"
                  : "border-border shadow-xl"
              }`}
            >
              {currentQuestion?.question ? (
                <div className="flex flex-col items-center gap-6">
                  <QuestionCard question={currentQuestion.question} shake={shake} />

                  {/* Input pill */}
                  <form onSubmit={handleSubmit} className="w-full max-w-xs flex gap-2">
                    <input
                      ref={inputRef}
                      autoFocus
                      type="number"
                      inputMode="numeric"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="Enter Answer"
                      className="w-full rounded-2xl border border-border-2 bg-surface-2 py-3.5 px-5 text-center font-mono text-2xl font-black text-white placeholder:text-muted/40 outline-none transition focus:border-accent focus:shadow-[0_0_18px_rgba(59,246,123,0.3)]"
                    />
                    <button
                      type="submit"
                      className="rounded-2xl bg-accent px-5 font-mono text-xl font-bold text-black hover:bg-accent-hover transition shadow-[0_0_16px_var(--accent-glow)] cursor-pointer"
                    >
                      ↵
                    </button>
                  </form>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                  <div className="h-8 w-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
                  <p className="font-mono text-xs text-muted">Awaiting next question...</p>
                </div>
              )}
            </div>

            {/* Tactile On-Screen Keypad (Screenshot 2) */}
            <div className="w-full">
              <Keypad
                onDigit={handleDigit}
                onBackspace={handleBackspace}
                onNegative={handleNegative}
                disabled={!currentQuestion?.question}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
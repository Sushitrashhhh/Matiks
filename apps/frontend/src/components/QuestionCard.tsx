import type { WsQuestion } from "@/types/ws";
import { cn } from "@/lib/cn";

const SIGN_SYMBOL: Record<WsQuestion["sign"], string> = {
  PLUS: "+",
  MINUS: "−",
  DIVIDE: "÷",
  MULTIPLICATION: "×",
};

export function QuestionCard({
  question,
  shake,
}: {
  question: WsQuestion;
  shake: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center select-none transition-transform",
        shake && "animate-shake",
      )}
    >
      {/* Exact Stacked Arithmetic Layout from Screenshot 2 */}
      <div className="flex flex-col items-end font-mono font-black tracking-tight text-white text-5xl sm:text-6xl md:text-7xl">
        <span className="tabular-nums pr-2 leading-tight">
          {question.operation1}
        </span>
        <div className="flex items-center gap-3 sm:gap-4 leading-tight">
          <span className="text-accent drop-shadow-[0_0_12px_var(--accent-glow)]">
            {SIGN_SYMBOL[question.sign]}
          </span>
          <span className="tabular-nums">{question.operation2}</span>
        </div>
      </div>

      <div className="w-36 sm:w-44 h-1 bg-border-2 rounded-full mt-3 mb-1" />
    </div>
  );
}

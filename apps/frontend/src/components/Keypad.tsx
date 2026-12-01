"use client";

import { useEffect } from "react";
import { cn } from "@/lib/cn";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "-", "0", "backspace"] as const;

export function Keypad({
  onDigit,
  onBackspace,
  onNegative,
  onSubmit,
  disabled,
}: {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onNegative?: () => void;
  onSubmit?: () => void;
  disabled?: boolean;
}) {
  // Physical keyboard support when the answer input isn't focused.
  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) onDigit(e.key);
      else if (e.key === "Backspace") onBackspace();
      else if (e.key === "-") (onNegative ?? (() => onDigit("-")))();
      else if (e.key === "Enter") onSubmit?.();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [disabled, onDigit, onBackspace, onNegative, onSubmit]);

  return (
    <div className="mx-auto w-full max-w-xs p-1 select-none">
      <div className="grid grid-cols-3 gap-2.5">
        {KEYS.map((key) => {
          const isBackspace = key === "backspace";
          const isNegative = key === "-";

          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              aria-label={isBackspace ? "Backspace" : isNegative ? "Toggle negative" : key}
              onClick={() => {
                if (isBackspace) onBackspace();
                else if (isNegative) (onNegative ?? (() => onDigit("-")))();
                else onDigit(key);
              }}
              className={cn(
                "flex h-14 cursor-pointer items-center justify-center rounded-2xl font-mono text-xl font-bold transition-all duration-150",
                "border border-border bg-surface-2 text-white active:scale-95 active:bg-surface-3",
                "hover:border-border-2 hover:bg-surface-3 focus:outline-none focus-visible:border-accent",
                "disabled:cursor-not-allowed disabled:opacity-40",
                isBackspace && "text-muted hover:text-white",
              )}
            >
              {isBackspace ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                  aria-hidden
                >
                  <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
                  <line x1="18" y1="9" x2="12" y2="15" />
                  <line x1="12" y1="9" x2="18" y2="15" />
                </svg>
              ) : (
                key
              )}
            </button>
          );
        })}
      </div>
      {onSubmit && (
        <button
          type="button"
          disabled={disabled}
          onClick={onSubmit}
          className="mt-2.5 flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl bg-accent font-mono text-sm font-black uppercase tracking-wider text-black shadow-[0_0_16px_var(--accent-glow)] transition hover:bg-accent-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Submit ↵
        </button>
      )}
    </div>
  );
}

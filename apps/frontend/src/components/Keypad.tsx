"use client";

import { cn } from "@/lib/cn";

export function Keypad({
  onDigit,
  onBackspace,
  onClear,
  onNegative,
  disabled,
}: {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear?: () => void;
  onNegative?: () => void;
  disabled?: boolean;
}) {
  const rows = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    ["-", "0", "backspace"],
  ];

  return (
    <div className="w-full max-w-xs mx-auto grid grid-cols-3 gap-2.5 p-1 select-none">
      {rows.flat().map((key) => {
        const isBackspace = key === "backspace";
        const isNegative = key === "-";

        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => {
              if (isBackspace) {
                onBackspace();
              } else if (isNegative) {
                if (onNegative) onNegative();
                else onDigit("-");
              } else {
                onDigit(key);
              }
            }}
            className={cn(
              "flex h-14 items-center justify-center rounded-2xl font-mono text-xl font-bold transition-all duration-150 cursor-pointer",
              "bg-surface-2 border border-border text-white active:scale-95 active:bg-surface-3",
              "hover:border-border-2 hover:bg-surface-3 focus:outline-none",
              isBackspace && "text-muted hover:text-white",
            )}
          >
            {isBackspace ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6"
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
  );
}

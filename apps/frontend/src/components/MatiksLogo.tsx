import { cn } from "@/lib/cn";

export function MatiksLogo({
  className,
  size = "md",
  showText = true,
  stacked = false,
}: {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  stacked?: boolean;
}) {
  const iconSizes = {
    sm: "h-6 w-6",
    md: "h-8 w-8",
    lg: "h-11 w-11",
    xl: "h-14 w-14",
  };

  const textSizes = {
    sm: "text-sm tracking-wider",
    md: "text-lg tracking-widest",
    lg: "text-2xl tracking-widest",
    xl: "text-3xl tracking-widest",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center select-none",
        stacked ? "flex-col items-center gap-1.5" : "gap-2.5",
        className,
      )}
    >
      {/* Exact Matiks geometric a/b icon glyph */}
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSizes[size], "shrink-0")}
      >
        {/* Left ring "a" */}
        <circle
          cx="17"
          cy="24"
          r="9"
          stroke="currentColor"
          strokeWidth="4.5"
          className="text-white"
        />
        {/* Center divider bar */}
        <line
          x1="24"
          y1="8"
          x2="24"
          y2="40"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="text-accent"
        />
        {/* Right ring "b" */}
        <circle
          cx="31"
          cy="24"
          r="9"
          stroke="currentColor"
          strokeWidth="4.5"
          className="text-white"
        />
      </svg>

      {showText && (
        <span
          className={cn(
            "font-mono font-black uppercase text-white leading-none",
            textSizes[size],
          )}
        >
          MATIKS
        </span>
      )}
    </div>
  );
}

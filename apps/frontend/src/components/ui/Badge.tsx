import { cn } from "@/lib/cn";

export function StatusDot({ active }: { active: boolean }) {
  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0">
      {active && (
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
      )}
      <span
        className={cn(
          "relative inline-flex h-2.5 w-2.5 rounded-full transition-colors",
          active
            ? "bg-accent shadow-[0_0_10px_2px_var(--accent-glow)]"
            : "bg-muted-2",
        )}
      />
    </span>
  );
}

export function RankBadge({
  rank = "AMATEUR",
  className,
}: {
  rank?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border border-cyan/40 bg-cyan/10 px-2.5 py-1 text-[11px] font-mono font-bold uppercase tracking-wider text-cyan",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-3.5 w-3.5 text-cyan"
      >
        <path d="M12 2L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-3zm0 4.5l1.6 3.2 3.5.5-2.5 2.5.6 3.5-3.2-1.7-3.2 1.7.6-3.5-2.5-2.5 3.5-.5L12 6.5z" />
      </svg>
      <span>{rank}</span>
    </div>
  );
}

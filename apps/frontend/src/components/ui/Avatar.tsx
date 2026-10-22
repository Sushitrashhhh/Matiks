import { cn } from "@/lib/cn";

const AVATAR_BG_COLORS = [
  "bg-surface-3 text-cyan border-cyan/40",
  "bg-surface-3 text-accent border-accent/40",
  "bg-surface-3 text-purple border-purple/40",
  "bg-surface-3 text-orange border-orange/40",
  "bg-surface-3 text-white border-white/30",
];

function getAvatarStyle(name: string): string {
  const charCode = name.charCodeAt(0) || 0;
  return AVATAR_BG_COLORS[charCode % AVATAR_BG_COLORS.length]!;
}

export function Avatar({
  name,
  className,
  ring = true,
}: {
  name: string;
  className?: string;
  ring?: boolean;
}) {
  const initials = (name || "U").slice(0, 2).toUpperCase();
  const colorStyle = getAvatarStyle(name || "U");

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full font-mono font-bold select-none",
        "h-10 w-10 text-xs border-2",
        ring ? "border-accent/80 shadow-[0_0_12px_-2px_var(--accent-glow)]" : "border-border-2",
        colorStyle,
        className,
      )}
    >
      <span>{initials}</span>
    </div>
  );
}

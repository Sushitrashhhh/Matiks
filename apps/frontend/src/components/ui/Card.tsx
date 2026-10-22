import { cn } from "@/lib/cn";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-5 text-foreground transition-all duration-200",
        "shadow-[0_8px_30px_rgba(0,0,0,0.6)]",
        className,
      )}
      {...props}
    />
  );
}

import { forwardRef } from "react";
import { cn } from "@/lib/cn";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    return (
      <label className="flex flex-col gap-1.5 text-left w-full">
        {label && (
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted">
            {label}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          className={cn(
            "rounded-xl border bg-surface-2 px-4 py-3 text-white placeholder:text-muted/50",
            "border-border-2 outline-none transition-all duration-200",
            "focus:border-accent focus:bg-surface-3 focus:shadow-[0_0_20px_-4px_var(--accent-glow)]",
            "disabled:cursor-not-allowed disabled:opacity-40",
            error && "border-danger focus:border-danger focus:shadow-[0_0_20px_-4px_var(--danger-glow)]",
            className,
          )}
          {...props}
        />
        {error && <span className="text-xs text-danger font-medium">{error}</span>}
      </label>
    );
  },
);
Input.displayName = "Input";

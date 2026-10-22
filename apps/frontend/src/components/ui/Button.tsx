import { forwardRef } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "outline-neon" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
};

const variantClasses: Record<ButtonVariant, string> = {
  // Solid electric lime button with dark black text and neon lime glow
  primary:
    "bg-accent text-black font-bold " +
    "shadow-[0_0_24px_-4px_var(--accent-glow)] " +
    "hover:bg-accent-hover hover:shadow-[0_0_32px_0px_var(--accent-glow)] " +
    "active:scale-[0.98]",

  // Sleek dark surface with subtle border (like REMATCH button in Screenshot 4)
  secondary:
    "bg-surface-2 border border-border-2 text-white font-medium " +
    "hover:border-border-2/80 hover:bg-surface-3 " +
    "active:scale-[0.98]",

  // Dark button with glowing neon lime border and green text (like NEW GAME button in Screenshot 4)
  "outline-neon":
    "bg-surface-2 border-2 border-accent text-accent font-bold " +
    "shadow-[0_0_20px_-4px_var(--accent-glow)] " +
    "hover:bg-surface-3 hover:shadow-[0_0_28px_0px_var(--accent-glow)] " +
    "active:scale-[0.98]",

  ghost:
    "bg-transparent text-muted hover:text-white hover:bg-white/5 " +
    "active:scale-[0.98]",

  danger:
    "bg-danger text-white font-semibold " +
    "shadow-[0_0_20px_-6px_var(--danger-glow)] " +
    "hover:brightness-110 " +
    "active:scale-[0.98]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "text-xs px-3.5 py-1.5 rounded-xl gap-1.5",
  md: "text-sm px-5 py-2.5 rounded-xl gap-2",
  lg: "text-base px-7 py-3.5 rounded-2xl gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = "primary", size = "md", isLoading, disabled, children, ...props },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center font-mono tracking-tight transition-all duration-200 cursor-pointer select-none",
          "disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none",
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {isLoading && (
          <span className="h-4 w-4 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin" />
        )}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";

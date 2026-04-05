import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  tone?: "neutral" | "accent";
}

export function Chip({
  className,
  active = false,
  tone = "neutral",
  type = "button",
  disabled = false,
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.72rem] font-medium tracking-[0.02em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-55",
        active
          ? tone === "accent"
            ? "bg-secondary text-white shadow-[0_10px_24px_rgba(0,83,220,0.18)]"
            : "bg-primary-container text-ink"
          : "bg-surface-high text-ink-muted hover:bg-surface-highest",
        className,
      )}
      {...props}
    />
  );
}

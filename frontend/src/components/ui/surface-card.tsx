import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

const toneStyles = {
  default: "bg-surface-lowest shadow-[0_16px_40px_rgba(42,52,57,0.06)]",
  muted: "bg-surface-low shadow-[0_10px_24px_rgba(42,52,57,0.04)]",
  glass:
    "bg-white/70 backdrop-blur-2xl shadow-[0_18px_40px_rgba(42,52,57,0.08)]",
  elevated: "bg-surface-highest shadow-[0_18px_48px_rgba(42,52,57,0.08)]",
};

export interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: keyof typeof toneStyles;
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingStyles = {
  none: "p-0",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

export function SurfaceCard({
  className,
  tone = "default",
  padding = "md",
  ...props
}: SurfaceCardProps) {
  return (
    <div
      className={cn(
        "rounded-[24px] text-ink ring-1 ring-black/5",
        toneStyles[tone],
        paddingStyles[padding],
        className,
      )}
      {...props}
    />
  );
}

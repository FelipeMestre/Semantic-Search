import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "accent" | "success";
}

const toneStyles = {
  neutral: "bg-surface-high text-ink-muted",
  accent: "bg-secondary-container text-secondary",
  success: "bg-[rgba(80,180,120,0.14)] text-[rgba(45,121,78,1)]",
};

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-center text-[0.64rem] font-semibold uppercase tracking-[0.12em]",
        toneStyles[tone],
        className,
      )}
      {...props}
    />
  );
}

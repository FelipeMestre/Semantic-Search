import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/cn";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  tone?: "default" | "accent";
}

export function IconButton({
  className,
  icon,
  tone = "default",
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-full transition-colors",
        tone === "accent"
          ? "bg-secondary text-white shadow-[0_12px_30px_rgba(0,83,220,0.18)]"
          : "bg-surface-low text-ink-muted hover:bg-surface-high",
        className,
      )}
      {...props}
    >
      {icon}
    </button>
  );
}

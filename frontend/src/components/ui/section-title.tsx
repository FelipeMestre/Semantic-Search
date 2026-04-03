import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export interface SectionTitleProps extends HTMLAttributes<HTMLDivElement> {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}

export function SectionTitle({
  className,
  eyebrow,
  title,
  description,
  align = "left",
  ...props
}: SectionTitleProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        align === "center"
          ? "items-center text-center"
          : "items-start text-left",
        className,
      )}
      {...props}
    >
      {eyebrow ? (
        <span className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-secondary">
          {eyebrow}
        </span>
      ) : null}
      <h2 className="font-display text-[clamp(1.8rem,3vw,3.35rem)] font-semibold tracking-[-0.04em] text-ink">
        {title}
      </h2>
      {description ? (
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}

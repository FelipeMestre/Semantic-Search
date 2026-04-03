import type { TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export interface TextareaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
}

export function TextareaField({
  className,
  label,
  hint,
  ...props
}: TextareaFieldProps) {
  return (
    <label className="flex flex-col gap-2">
      {label ? (
        <span className="text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
          {label}
        </span>
      ) : null}
      <textarea
        className={cn(
          "min-h-32 resize-none rounded-[24px] bg-surface-low px-5 py-4 text-sm leading-6 text-ink outline-none ring-1 ring-black/5 placeholder:text-ink-subtle focus:ring-secondary/25",
          className,
        )}
        {...props}
      />
      {hint ? <span className="text-xs text-ink-subtle">{hint}</span> : null}
    </label>
  );
}

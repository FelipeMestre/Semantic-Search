import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export function TextField({
  className,
  label,
  hint,
  ...props
}: TextFieldProps) {
  return (
    <label className="flex flex-col gap-2">
      {label ? (
        <span className="text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
          {label}
        </span>
      ) : null}
      <input
        className={cn(
          "h-11 rounded-[16px] bg-surface-low px-4 text-sm text-ink outline-none ring-1 ring-black/5 placeholder:text-ink-subtle focus:ring-secondary/25",
          className,
        )}
        {...props}
      />
      {hint ? <span className="text-xs text-ink-subtle">{hint}</span> : null}
    </label>
  );
}

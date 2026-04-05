import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/cn";

const variantStyles = {
  primary:
    "bg-[linear-gradient(135deg,var(--secondary),var(--tertiary))] text-white shadow-[0_18px_38px_rgba(0,83,220,0.22)] hover:brightness-[1.03]",
  secondary: "bg-surface-highest text-ink hover:bg-surface-high",
  ghost: "bg-transparent text-secondary hover:bg-surface-low",
  subtle:
    "bg-white/85 text-ink shadow-[0_12px_30px_rgba(42,52,57,0.05)] hover:bg-white",
};

const sizeStyles = {
  sm: "h-9 px-3.5 text-[0.78rem]",
  md: "h-11 px-4.5 text-sm",
  lg: "h-12 px-5 text-sm",
  icon: "size-10 justify-center px-0",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variantStyles;
  size?: keyof typeof sizeStyles;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  leadingIcon,
  trailingIcon,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center gap-2 rounded-[14px] border border-transparent font-medium tracking-[-0.01em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-50",
        variantStyles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    >
      {leadingIcon}
      {children}
      {trailingIcon}
    </button>
  );
}

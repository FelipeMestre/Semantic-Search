import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/cn";

interface CarouselProps extends HTMLAttributes<HTMLDivElement> {
  activeIndex: number;
  children: ReactNode;
  trackClassName?: string;
}

export function Carousel({
  activeIndex,
  children,
  className,
  trackClassName,
  ...props
}: CarouselProps) {
  return (
    <div className={cn("overflow-hidden", className)} {...props}>
      <div
        className={cn(
          "flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
          trackClassName,
        )}
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {children}
      </div>
    </div>
  );
}

export function CarouselSlide({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("min-w-full shrink-0", className)} {...props} />;
}

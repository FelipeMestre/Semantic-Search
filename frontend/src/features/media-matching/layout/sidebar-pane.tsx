import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function SidebarPane({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <aside
      className={cn(
        "w-full lg:w-[320px] lg:min-w-[320px] lg:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

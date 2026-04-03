import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function SidebarPane({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <aside
      className={cn(
        "w-full lg:w-[280px] lg:min-w-[280px] lg:shrink-0 xl:w-[300px] xl:min-w-[300px] 2xl:w-[320px] 2xl:min-w-[320px]",
        className,
      )}
      {...props}
    />
  );
}

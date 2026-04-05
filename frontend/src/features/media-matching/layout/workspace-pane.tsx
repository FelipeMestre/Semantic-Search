import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function WorkspacePane({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("min-w-0", className)} {...props} />;
}

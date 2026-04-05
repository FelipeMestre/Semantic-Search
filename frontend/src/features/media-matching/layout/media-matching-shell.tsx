import type { ReactNode } from "react";

import { AppSidebar } from "./app-sidebar";

interface MediaMatchingShellProps {
  children: ReactNode;
  topNavigation: ReactNode;
  activeSidebarItem?: "Current Match" | "History";
}

export function MediaMatchingShell({
  children,
  topNavigation,
  activeSidebarItem = "Current Match",
}: MediaMatchingShellProps) {
  return (
    <div className="flex min-h-screen bg-background text-ink">
      <AppSidebar activeLabel={activeSidebarItem} />
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(219,225,255,0.65),transparent_36%),radial-gradient(circle_at_bottom,rgba(112,115,255,0.08),transparent_28%)]" />
        <div className="relative flex min-h-screen flex-col">
          {topNavigation}
          <main className="flex-1 overflow-y-auto px-4 pt-2 pb-5 lg:px-8 lg:py-7">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

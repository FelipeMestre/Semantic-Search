import { Button } from "@/components/ui/button";
import {
  ArchiveIcon,
  BookmarkIcon,
  CheckIcon,
  HistoryIcon,
  HomeIcon,
} from "@/components/ui/icons";
import { cn } from "@/lib/cn";

const navItems = [
  { label: "Current Match", icon: HomeIcon },
  { label: "History", icon: HistoryIcon },
] as const;

interface AppSidebarProps {
  activeLabel?: (typeof navItems)[number]["label"];
}

export function AppSidebar({ activeLabel = "Current Match" }: AppSidebarProps) {
  return (
    <aside className="hidden w-[240px] shrink-0 flex-col border-r border-black/5 bg-[rgba(240,244,247,0.92)] px-4 py-5 xl:flex">
      <div className="flex items-center gap-3 px-2">
        <div className="flex size-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--secondary),var(--tertiary))] text-white shadow-[0_12px_24px_rgba(0,83,220,0.22)]">
          <CheckIcon className="size-4" />
        </div>
        <div>
          <div className="text-sm font-semibold tracking-[-0.02em] text-ink">
            Honeyjar AI
          </div>
          <div className="text-[0.63rem] uppercase tracking-[0.18em] text-ink-subtle">
            Media analyst
          </div>
        </div>
      </div>

      <nav className="mt-8 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.label === activeLabel;

          return (
            <button
              key={item.label}
              type="button"
              className={cn(
                "flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left text-[0.78rem] font-medium transition-colors",
                active
                  ? "bg-white text-secondary shadow-[0_12px_24px_rgba(42,52,57,0.06)]"
                  : "text-ink-muted hover:bg-white/70",
              )}
            >
              <Icon className="size-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 px-1">
        <div className="space-y-1 text-[0.74rem] text-ink-subtle">
          <button
            type="button"
            className="block w-full rounded-xl px-3 py-2 text-left hover:bg-white/70"
          >
            Help Center
          </button>
          <button
            type="button"
            className="block w-full rounded-xl px-3 py-2 text-left hover:bg-white/70"
          >
            Log Out
          </button>
        </div>
      </div>
    </aside>
  );
}

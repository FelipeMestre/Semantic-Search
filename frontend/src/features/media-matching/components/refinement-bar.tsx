import type { RefinementOption } from "../lib/types";

import { Chip } from "@/components/ui/chip";
import { FilterIcon } from "@/components/ui/icons";

interface RefinementBarProps {
  options: RefinementOption[];
  activeIds: RefinementOption["id"][];
  onToggle: (id: RefinementOption["id"]) => void;
}

export function RefinementBar({
  options,
  activeIds,
  onToggle,
}: RefinementBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-[22px] bg-white/80 px-3 py-3 shadow-[0_12px_34px_rgba(42,52,57,0.06)] ring-1 ring-black/5 backdrop-blur-xl">
      <div className="mr-1 inline-flex items-center gap-2 rounded-full bg-surface-low px-3 py-2 text-[0.72rem] font-medium text-ink-muted">
        <FilterIcon className="size-4" />
        Match refinement
      </div>
      {options.map((option) => (
        <Chip
          key={option.id}
          active={activeIds.includes(option.id)}
          tone="accent"
          title={option.hint}
          onClick={() => onToggle(option.id)}
        >
          {option.label}
        </Chip>
      ))}
    </div>
  );
}

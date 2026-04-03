import type { Scenario, ScenarioHistoryItem } from "../lib/types";

import { Button } from "@/components/ui/button";
import { SurfaceCard } from "@/components/ui/surface-card";
import { SendIcon, SparklesIcon } from "@/components/ui/icons";
import { TextareaField } from "@/components/ui/textarea-field";

interface ContextSidebarProps {
  scenario: Scenario;
  activeBrief: string;
  history: ScenarioHistoryItem[];
  refinementValue: string;
  onRefinementChange: (value: string) => void;
  onRefinementSubmit: () => void;
}

export function ContextSidebar({
  scenario,
  activeBrief,
  history,
  refinementValue,
  onRefinementChange,
  onRefinementSubmit,
}: ContextSidebarProps) {
  return (
    <div className="space-y-4">
      <SurfaceCard className="space-y-4">
        <div className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
          Conversation history
        </div>
        <div className="space-y-3">
          {history.map((item) => (
            <div
              key={item.id}
              className="rounded-[18px] bg-surface-low px-4 py-3"
            >
              <div className="text-sm font-medium text-ink">{item.label}</div>
              <div className="mt-1 text-xs uppercase tracking-widest text-ink-subtle">
                {item.timeAgo}
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>

      <SurfaceCard className="space-y-4">
        <TextareaField
          label="Type a refinement"
          value={refinementValue}
          onChange={(event) => onRefinementChange(event.target.value)}
          placeholder="e.g. Only show reporters in London, exclude newsletter writers, favor climate tech"
          className="min-h-28"
        />
        <Button
          trailingIcon={<SendIcon className="size-4" />}
          className="w-full justify-center"
          onClick={onRefinementSubmit}
        >
          Apply refinement
        </Button>
      </SurfaceCard>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useRef } from "react";

import type { ScenarioHistoryItem } from "../lib/types";

import { Button } from "@/components/ui/button";
import { SendIcon } from "@/components/ui/icons";
import { SurfaceCard } from "@/components/ui/surface-card";
import { TextareaField } from "@/components/ui/textarea-field";

interface ContextSidebarProps {
  history: ScenarioHistoryItem[];
  refinementValue: string;
  onRefinementChange: (value: string) => void;
  onRefinementSubmit: () => void;
  isRefining?: boolean;
}

export function ContextSidebar({
  history,
  refinementValue,
  onRefinementChange,
  onRefinementSubmit,
  isRefining = false,
}: ContextSidebarProps) {
  const historyContainerRef = useRef<HTMLDivElement>(null);
  const lastHistoryItemId = useMemo(
    () => history[history.length - 1]?.id,
    [history],
  );

  useEffect(() => {
    const historyContainer = historyContainerRef.current;

    if (!historyContainer || !lastHistoryItemId) {
      return;
    }

    const animationFrame = window.requestAnimationFrame(() => {
      historyContainer.scrollTo({
        top: historyContainer.scrollHeight,
        behavior: "smooth",
      });
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, [lastHistoryItemId]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden">
      <SurfaceCard className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
        <div className="shrink-0 text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
          Conversation history
        </div>
        <div
          ref={historyContainerRef}
          className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1"
        >
          {history.map((item) => (
            <div
              key={item.id}
              className="rounded-[20px] bg-surface-low px-4 py-4"
            >
              <div className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                {item.title}
              </div>
              <div className="mt-2 text-sm leading-6 text-ink">
                {item.content}
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>

      <SurfaceCard className="mt-auto shrink-0 space-y-4">
        <TextareaField
          label="Type a refinement"
          value={refinementValue}
          onChange={(event) => onRefinementChange(event.target.value)}
          placeholder="e.g. Only show reporters in London, exclude newsletter writers, favor climate tech"
          className="min-h-28"
          disabled={isRefining}
        />
        <Button
          trailingIcon={<SendIcon className="size-4" />}
          className="w-full justify-center"
          onClick={onRefinementSubmit}
          disabled={isRefining || !refinementValue.trim()}
        >
          {isRefining ? "Refining results\u2026" : "Apply refinement"}
        </Button>
      </SurfaceCard>
    </div>
  );
}

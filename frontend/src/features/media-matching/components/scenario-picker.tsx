import type { Scenario, ScenarioId } from "../lib/types";

import { Chip } from "@/components/ui/chip";

interface ScenarioPickerProps {
  scenarios: Scenario[];
  activeScenarioId: ScenarioId;
  onSelect: (scenarioId: ScenarioId) => void;
}

export function ScenarioPicker({
  scenarios,
  activeScenarioId,
  onSelect,
}: ScenarioPickerProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      {scenarios.map((scenario) => (
        <Chip
          key={scenario.id}
          active={scenario.id === activeScenarioId}
          tone="accent"
          onClick={() => onSelect(scenario.id)}
        >
          {scenario.shortLabel}
        </Chip>
      ))}
    </div>
  );
}

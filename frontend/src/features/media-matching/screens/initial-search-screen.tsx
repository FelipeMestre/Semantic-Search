import type { Scenario, ScenarioId } from "../lib/types";

import { SectionTitle } from "@/components/ui/section-title";
import { BriefComposer } from "../components/brief-composer";
import { ScenarioPicker } from "../components/scenario-picker";

interface InitialSearchScreenProps {
  scenario: Scenario;
  scenarios: Scenario[];
  activeScenarioId: ScenarioId;
  brief: string;
  onSelectScenario: (scenarioId: ScenarioId) => void;
  onBriefChange: (value: string) => void;
  onSubmit: () => void;
}

export function InitialSearchScreen({
  scenario,
  scenarios,
  activeScenarioId,
  brief,
  onSelectScenario,
  onBriefChange,
  onSubmit,
}: InitialSearchScreenProps) {
  return (
    <section className="flex min-h-[calc(100vh-10rem)] flex-col items-center justify-center gap-10 pb-14 pt-8">
      <div className="space-y-5">
        <ScenarioPicker
          scenarios={scenarios}
          activeScenarioId={activeScenarioId}
          onSelect={onSelectScenario}
        />
        <SectionTitle
          align="center"
          eyebrow={scenario.angle}
          title={scenario.headline}
          description={scenario.description}
          className="mx-auto max-w-3xl"
        />
      </div>

      <div className="w-full">
        <BriefComposer
          value={brief}
          placeholder={scenario.promptHint}
          onChange={onBriefChange}
          onSubmit={onSubmit}
        />
      </div>
    </section>
  );
}

import type {
  RefinementOption,
  ReporterMatch,
  Scenario,
  ScenarioHistoryItem,
} from "../lib/types";

import { EmptyPanel } from "@/components/ui/empty-panel";
import { SectionTitle } from "@/components/ui/section-title";
import { SidebarPane } from "../layout/sidebar-pane";
import { WorkspacePane } from "../layout/workspace-pane";
import { ContextSidebar } from "../components/context-sidebar";
import { ExportActions } from "../components/export-actions";
import { RefinementBar } from "../components/refinement-bar";
import { ReporterMatchCard } from "../components/reporter-match-card";

interface ResultsRefinementScreenProps {
  scenario: Scenario;
  matches: ReporterMatch[];
  activeBrief: string;
  history: ScenarioHistoryItem[];
  activeRefinementIds: RefinementOption["id"][];
  refinementDraft: string;
  emailCopied: boolean;
  onToggleRefinement: (id: RefinementOption["id"]) => void;
  onRefinementChange: (value: string) => void;
  onRefinementSubmit: () => void;
  onExportCsv: () => void;
  onCopyEmailList: () => void;
}

export function ResultsRefinementScreen({
  scenario,
  matches,
  activeBrief,
  history,
  activeRefinementIds,
  refinementDraft,
  emailCopied,
  onToggleRefinement,
  onRefinementChange,
  onRefinementSubmit,
  onExportCsv,
  onCopyEmailList,
}: ResultsRefinementScreenProps) {
  return (
    <section className="grid items-start gap-6 grid-cols-[320px_minmax(0,1fr)]">
      <SidebarPane>
        <ContextSidebar
          scenario={scenario}
          activeBrief={activeBrief}
          history={history}
          refinementValue={refinementDraft}
          onRefinementChange={onRefinementChange}
          onRefinementSubmit={onRefinementSubmit}
        />
      </SidebarPane>

      <WorkspacePane className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <SectionTitle
            eyebrow="Media shortlist"
            title={`Top ${matches.length} reporter candidates`}
            description="Ranked using the current brief, outlet constraints, geography filters, and the refinements applied in the workspace."
          />
          <ExportActions
            onExportCsv={onExportCsv}
            onCopyEmailList={onCopyEmailList}
            emailCopied={emailCopied}
          />
        </div>

        <RefinementBar
          options={scenario.refinementOptions}
          activeIds={activeRefinementIds}
          onToggle={onToggleRefinement}
        />

        {matches.length ? (
          <div className="space-y-5">
            {matches.map((match) => (
              <ReporterMatchCard key={match.id} match={match} />
            ))}
          </div>
        ) : (
          <EmptyPanel
            title="No matches remain"
            description="Relax one of the outlet or refinement filters to repopulate the ranked shortlist."
          />
        )}
      </WorkspacePane>
    </section>
  );
}

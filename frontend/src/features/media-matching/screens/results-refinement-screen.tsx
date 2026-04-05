import type { ReporterMatch, ScenarioHistoryItem } from "../lib/types";

import { EmptyPanel } from "@/components/ui/empty-panel";
import { SectionTitle } from "@/components/ui/section-title";
import { SidebarPane } from "../layout/sidebar-pane";
import { WorkspacePane } from "../layout/workspace-pane";
import { ContextSidebar } from "../components/context-sidebar";
import { ExportActions } from "../components/export-actions";
import { ReporterMatchCard } from "../components/reporter-match-card";

interface ResultsRefinementScreenProps {
  matches: ReporterMatch[];
  history: ScenarioHistoryItem[];
  refinementDraft: string;
  emailCopied: boolean;
  onRefinementChange: (value: string) => void;
  onRefinementSubmit: () => void;
  onExportCsv: () => void;
  onCopyEmailList: () => void;
}

export function ResultsRefinementScreen({
  matches,
  history,
  refinementDraft,
  emailCopied,
  onRefinementChange,
  onRefinementSubmit,
  onExportCsv,
  onCopyEmailList,
}: ResultsRefinementScreenProps) {
  return (
    <section className="grid min-h-0 gap-6 overflow-hidden lg:h-[calc(100vh-8rem)] lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)] 2xl:grid-cols-[320px_minmax(0,1fr)]">
      <SidebarPane className="h-full min-h-0 overflow-hidden">
        <ContextSidebar
          history={history}
          refinementValue={refinementDraft}
          onRefinementChange={onRefinementChange}
          onRefinementSubmit={onRefinementSubmit}
        />
      </SidebarPane>

      <WorkspacePane className="flex h-full min-h-0 flex-col gap-6 overflow-hidden">
        <div className="flex shrink-0 flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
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

        {matches.length ? (
          <div className="min-h-0 flex-1 overflow-y-auto pr-2">
            <div className="space-y-5 pb-2">
              {matches.map((match) => (
                <ReporterMatchCard key={match.id} match={match} />
              ))}
            </div>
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

"use client";

import { useEffect, useMemo, useReducer, useState } from "react";

import { MediaMatchingShell } from "./layout/media-matching-shell";
import { TopNavigation } from "./layout/top-navigation";
import { InitialSearchScreen } from "./screens/initial-search-screen";
import { ClarifyingQuestionsScreen } from "./screens/clarifying-questions-screen";
import { ResultsRefinementScreen } from "./screens/results-refinement-screen";
import { getScenarioList } from "./lib/mock-data";
import { createInitialState, mediaMatchingReducer } from "./lib/reducer";
import {
  buildCsv,
  buildEmailString,
  buildRefinementAcknowledgement,
  getActiveScenario,
  getVisibleMatches,
} from "./lib/selectors";
import type { ScenarioHistoryItem } from "./lib/types";

function buildHistoryFromTranscript(
  transcript: { id: string; content: string }[],
): ScenarioHistoryItem[] {
  return transcript
    .filter((message) => message.id.startsWith("manual-refinement"))
    .slice()
    .reverse()
    .map((message, index) => ({
      id: message.id,
      label: message.content,
      timeAgo: index === 0 ? "just now" : `${index + 1} refinements ago`,
    }));
}

export function MediaMatchingExperience() {
  const [state, dispatch] = useReducer(
    mediaMatchingReducer,
    undefined,
    createInitialState,
  );
  const [emailCopied, setEmailCopied] = useState(false);
  const scenarios = useMemo(() => getScenarioList(), []);
  const activeScenario = useMemo(() => getActiveScenario(state), [state]);
  const visibleMatches = useMemo(
    () => getVisibleMatches(state, activeScenario),
    [activeScenario, state],
  );

  useEffect(() => {
    if (!emailCopied) {
      return undefined;
    }

    const timeout = window.setTimeout(() => setEmailCopied(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [emailCopied]);

  const history = useMemo(
    () =>
      [
        ...buildHistoryFromTranscript(state.transcript),
        ...activeScenario.history,
      ].slice(0, 4),
    [activeScenario.history, state.transcript],
  );
  const canSubmitClarifying =
    state.clarifyingAnswers.outletTypes.length > 0 &&
    state.clarifyingAnswers.geographies.length > 0;

  const handleExportCsv = () => {
    const csv = buildCsv(visibleMatches);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${activeScenario.id}-media-matches.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyEmailList = async () => {
    try {
      await navigator.clipboard.writeText(buildEmailString(visibleMatches));
      setEmailCopied(true);
    } catch {}
  };

  const handleManualRefinementSubmit = () => {
    const acknowledgement = buildRefinementAcknowledgement(
      state.manualRefinementDraft,
      activeScenario,
    );

    dispatch({
      type: "applyManualRefinement",
      applied: acknowledgement.applied,
    });
  };

  const topNavigation = (
    <TopNavigation
      activeTab="Media Matching"
      primaryActionLabel="New Pitch"
      onPrimaryAction={() => dispatch({ type: "reset" })}
      secondaryActionLabel={
        state.flowStep === "results" ? "Export Report" : undefined
      }
      onSecondaryAction={
        state.flowStep === "results" ? handleExportCsv : undefined
      }
    />
  );

  return (
    <MediaMatchingShell topNavigation={topNavigation}>
      {state.flowStep === "initial" ? (
        <InitialSearchScreen
          scenario={activeScenario}
          scenarios={scenarios}
          activeScenarioId={state.activeScenarioId}
          brief={state.draftBrief}
          onSelectScenario={(scenarioId) =>
            dispatch({ type: "selectScenario", scenarioId })
          }
          onBriefChange={(value) => dispatch({ type: "updateBrief", value })}
          onSubmit={() => dispatch({ type: "submitBrief" })}
        />
      ) : null}

      {state.flowStep === "clarifying" ? (
        <ClarifyingQuestionsScreen
          scenario={activeScenario}
          transcript={state.transcript}
          answers={state.clarifyingAnswers}
          canSubmit={canSubmitClarifying}
          onToggleOutletType={(value) =>
            dispatch({ type: "toggleOutletType", value })
          }
          onToggleGeography={(value) =>
            dispatch({ type: "toggleGeography", value })
          }
          onFocusPublicationsChange={(value) =>
            dispatch({ type: "updateFocusPublications", value })
          }
          onCompetitorsChange={(value) =>
            dispatch({ type: "updateCompetitors", value })
          }
          onSubmit={() => {
            if (!canSubmitClarifying) {
              return;
            }

            dispatch({ type: "submitClarifying" });
          }}
        />
      ) : null}

      {state.flowStep === "results" ? (
        <ResultsRefinementScreen
          scenario={activeScenario}
          matches={visibleMatches}
          activeBrief={state.draftBrief}
          history={history}
          activeRefinementIds={state.activeRefinementIds}
          refinementDraft={state.manualRefinementDraft}
          emailCopied={emailCopied}
          onToggleRefinement={(id) =>
            dispatch({ type: "toggleRefinement", value: id })
          }
          onRefinementChange={(value) =>
            dispatch({ type: "updateManualRefinementDraft", value })
          }
          onRefinementSubmit={handleManualRefinementSubmit}
          onExportCsv={handleExportCsv}
          onCopyEmailList={handleCopyEmailList}
        />
      ) : null}
    </MediaMatchingShell>
  );
}

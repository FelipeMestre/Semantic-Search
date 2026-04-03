"use client";

import { useEffect, useMemo, useReducer, useState } from "react";

import { Carousel, CarouselSlide } from "@/components/ui/carousel";

import { InitialSearchScreen } from "./screens/initial-search-screen";
import { ClarifyingQuestionsScreen } from "./screens/clarifying-questions-screen";
import { ResultsRefinementScreen } from "./screens/results-refinement-screen";
import { MediaMatchingShell } from "./layout/media-matching-shell";
import { TopNavigation } from "./layout/top-navigation";
import { getAdjacentFlowStep, getFlowStepIndex } from "./lib/flow";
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
  transcript: { id: string; content: string; role?: "user" | "assistant" }[],
): ScenarioHistoryItem[] {
  return transcript
    .filter(
      (message) =>
        message.id === "assistant-summary" ||
        message.id.startsWith("manual-refinement"),
    )
    .map((message) => ({
      id: message.id,
      title:
        message.id === "assistant-summary"
          ? "Current targeting"
          : "Manual refinement",
      content: message.content,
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
  const activeStepIndex = useMemo(
    () => getFlowStepIndex(state.flowStep),
    [state.flowStep],
  );
  const previousStep = useMemo(
    () => getAdjacentFlowStep(state.flowStep, "previous", state.unlockedSteps),
    [state.flowStep, state.unlockedSteps],
  );
  const nextStep = useMemo(
    () => getAdjacentFlowStep(state.flowStep, "next", state.unlockedSteps),
    [state.flowStep, state.unlockedSteps],
  );

  useEffect(() => {
    if (!emailCopied) {
      return undefined;
    }

    const timeout = window.setTimeout(() => setEmailCopied(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [emailCopied]);

  const history = useMemo(
    () => [
      ...activeScenario.history,
      ...buildHistoryFromTranscript(state.transcript),
    ],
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
      onPrevious={
        previousStep
          ? () => dispatch({ type: "navigateToStep", step: previousStep })
          : undefined
      }
      onNext={
        nextStep
          ? () => dispatch({ type: "navigateToStep", step: nextStep })
          : undefined
      }
      previousDisabled={!previousStep}
      nextDisabled={!nextStep}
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
      <Carousel activeIndex={activeStepIndex}>
        <CarouselSlide>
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
        </CarouselSlide>

        <CarouselSlide>
          <ClarifyingQuestionsScreen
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
        </CarouselSlide>

        <CarouselSlide>
          <ResultsRefinementScreen
            matches={visibleMatches}
            history={history}
            refinementDraft={state.manualRefinementDraft}
            emailCopied={emailCopied}
            onRefinementChange={(value) =>
              dispatch({ type: "updateManualRefinementDraft", value })
            }
            onRefinementSubmit={handleManualRefinementSubmit}
            onExportCsv={handleExportCsv}
            onCopyEmailList={handleCopyEmailList}
          />
        </CarouselSlide>
      </Carousel>
    </MediaMatchingShell>
  );
}

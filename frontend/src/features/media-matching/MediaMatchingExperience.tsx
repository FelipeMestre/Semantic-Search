"use client";

import { useCallback, useMemo, useReducer, useTransition } from "react";

import { Carousel, CarouselSlide } from "@/components/ui/carousel";

import { buildClarifyingSummary } from "./lib/format";
import { getAdjacentFlowStep, getFlowStepIndex } from "./lib/flow";
import type { MatchingSearchActionResult } from "./lib/matching-contracts";
import { getScenarioList } from "./lib/mock-data";
import {
  buildMatchingSearchInput,
  createMatchingSearchKey,
} from "./lib/matching-query";
import { createInitialState, createMediaMatchingReducer } from "./lib/reducer";
import {
  buildCsv,
  buildRefinementAcknowledgement,
  getActiveScenario,
  getVisibleMatches,
} from "./lib/selectors";
import type {
  MatchingSearchInput,
  OutletTypeOption,
  ScenarioHistoryItem,
} from "./lib/types";
import { MediaMatchingShell } from "./layout/media-matching-shell";
import { TopNavigation } from "./layout/top-navigation";
import { ClarifyingQuestionsScreen } from "./screens/clarifying-questions-screen";
import { InitialSearchScreen } from "./screens/initial-search-screen";
import { ResultsRefinementScreen } from "./screens/results-refinement-screen";

function buildHistoryFromTranscript(
  transcript: { id: string; content: string; role?: "user" | "assistant" }[],
): ScenarioHistoryItem[] {
  return transcript
    .filter(
      (message) =>
        message.id === "user-brief" ||
        message.id === "assistant-summary" ||
        message.id.startsWith("manual-refinement"),
    )
    .map((message) => ({
      id: message.id,
      title:
        message.id === "user-brief"
          ? "Prompt"
          : message.id === "assistant-summary"
            ? "Current targeting"
            : "Manual refinement",
      content: message.content,
    }));
}

function buildQuerySummaryText(input: MatchingSearchInput) {
  return buildClarifyingSummary(
    input.outletTypes,
    input.geographies,
    input.focusPublications ?? "",
    input.competitors ?? "",
  );
}

interface MediaMatchingExperienceProps {
  runMatchingSearch: (
    input: MatchingSearchInput,
  ) => Promise<MatchingSearchActionResult>;
  outletTypeOptions: OutletTypeOption[];
  outletTypeOptionsError?: string | null;
}

export function MediaMatchingExperience({
  runMatchingSearch,
  outletTypeOptions,
  outletTypeOptionsError,
}: MediaMatchingExperienceProps) {
  const availableOutletTypeIds = useMemo(
    () => outletTypeOptions.map((option) => option.id),
    [outletTypeOptions],
  );
  const reducer = useMemo(
    () => createMediaMatchingReducer(availableOutletTypeIds),
    [availableOutletTypeIds],
  );
  const [state, dispatch] = useReducer(
    reducer,
    availableOutletTypeIds,
    createInitialState,
  );
  const [isPending, startTransition] = useTransition();
  const scenarios = useMemo(() => getScenarioList(), []);
  const activeScenario = useMemo(() => getActiveScenario(state), [state]);
  const visibleMatches = useMemo(
    () => getVisibleMatches(state),
    [state.serverMatches, state.clarifyingAnswers, state.activeRefinementIds],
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
  const isSearching = state.searchStatus === "pending" || isPending;

  const history = useMemo(
    () => buildHistoryFromTranscript(state.transcript),
    [state.transcript],
  );
  const canSubmitClarifying =
    state.clarifyingAnswers.outletTypes.length > 0 &&
    state.clarifyingAnswers.geographies.length > 0;

  const handleExportCsv = useCallback(() => {
    const csv = buildCsv(visibleMatches);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${activeScenario.id}-media-matches.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }, [visibleMatches, activeScenario.id]);

  const handleManualRefinementSubmit = useCallback(() => {
    const acknowledgement = buildRefinementAcknowledgement(
      state.manualRefinementDraft,
      activeScenario,
    );

    dispatch({
      type: "applyManualRefinement",
      applied: acknowledgement.applied,
    });
  }, [state.manualRefinementDraft, activeScenario]);

  const handleRefinementChange = useCallback(
    (value: string) =>
      dispatch({ type: "updateManualRefinementDraft", value }),
    [],
  );

  const handleSearchSubmit = () => {
    if (!canSubmitClarifying || isSearching) {
      return;
    }

    const request = buildMatchingSearchInput(state);
    const queryKey = createMatchingSearchKey(request);
    const querySummaryText = buildQuerySummaryText(request);

    dispatch({ type: "startSearch" });

    startTransition(async () => {
      const result = await runMatchingSearch(request);

      if (result.status === "success") {
        dispatch({
          type: "searchSucceeded",
          queryKey,
          reporters: result.data.reporters,
          querySummaryText:
            buildQuerySummaryText(result.data.querySummary) || querySummaryText,
        });

        return;
      }

      dispatch({
        type: "searchFailed",
        error: result.message,
      });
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
      previousDisabled={!previousStep || isSearching}
      nextDisabled={!nextStep || isSearching}
      primaryActionLabel="New Pitch"
      onPrimaryAction={() => dispatch({ type: "reset" })}
      secondaryActionLabel={
        state.flowStep === "results" && visibleMatches.length > 0
          ? "Export Report"
          : undefined
      }
      onSecondaryAction={
        state.flowStep === "results" && visibleMatches.length > 0
          ? handleExportCsv
          : undefined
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
            outletTypeOptions={outletTypeOptions}
            canSubmit={canSubmitClarifying}
            isSearching={isSearching}
            errorMessage={state.searchError}
            outletTypeOptionsError={outletTypeOptionsError}
            showStaleNotice={state.resultsAreStale}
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
            onSubmit={handleSearchSubmit}
          />
        </CarouselSlide>

        <CarouselSlide>
          <ResultsRefinementScreen
            matches={visibleMatches}
            history={history}
            refinementDraft={state.manualRefinementDraft}
            onRefinementChange={handleRefinementChange}
            onRefinementSubmit={handleManualRefinementSubmit}
            onExportCsv={handleExportCsv}
          />
        </CarouselSlide>
      </Carousel>
    </MediaMatchingShell>
  );
}

"use client";

import { useEffect, useMemo, useReducer, useRef, useTransition, useCallback } from "react";
import { Carousel, CarouselSlide } from "@/components/ui/carousel";

import { createConversation, getConversation } from "./lib/conversation-api";
import { buildClarifyingSummary } from "./lib/format";
import { getAdjacentFlowStep, getFlowStepIndex } from "./lib/flow";
import type {
  MatchingReporterApiDto,
  MatchingSearchActionResult,
} from "./lib/matching-contracts";
import { mapReporter } from "./lib/matching-mappers";
import { getScenarioList } from "./lib/scenario-config";
import {
  buildMatchingSearchInput,
  createMatchingSearchKey,
} from "./lib/matching-query";
import { createInitialState, createMediaMatchingReducer } from "./lib/reducer";
import {
  buildCsv,
  getActiveScenario,
  getVisibleMatches,
} from "./lib/selectors";
import type {
  Geography,
  MatchingSearchInput,
  OutletType,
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
        message.id.startsWith("manual-refinement") ||
        message.id.startsWith("refinement-"),
    )
    .map((message) => ({
      id: message.id,
      title:
        message.id === "user-brief"
          ? "Prompt"
          : message.id === "assistant-summary"
            ? "Current targeting"
            : message.id.startsWith("refinement-result-")
              ? "Refined results"
              : "Refinement",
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
  initialConversationId?: string;
}

function updateConversationIdInUrl(conversationId: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("conversationId", conversationId);
  window.history.replaceState(null, "", url.toString());
}

export function MediaMatchingExperience({
  runMatchingSearch,
  outletTypeOptions,
  outletTypeOptionsError,
  initialConversationId,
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
  const conversationInitializedRef = useRef(false);

  useEffect(() => {
    if (conversationInitializedRef.current) {
      return;
    }

    conversationInitializedRef.current = true;

    function applyNewConversation(conversationId: string) {
      dispatch({ type: "setConversationId", conversationId });
      updateConversationIdInUrl(conversationId);
    }

    function handleConversationError(error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to initialize conversation";
      dispatch({ type: "conversationFailed", error: message });
    }

    function initializeNewConversation() {
      createConversation()
        .then((conversation) => applyNewConversation(conversation.id))
        .catch(handleConversationError);
    }

    if (initialConversationId) {
      getConversation(initialConversationId)
        .then((conversation) => {
          const filters = conversation.filters ?? {};
          const snapshot = conversation.resultSnapshot as {
            reporters?: MatchingReporterApiDto[];
          } | null;
          const snapshotReporters = snapshot?.reporters;
          const reporters =
            Array.isArray(snapshotReporters) && snapshotReporters.length > 0
              ? snapshotReporters.map(mapReporter)
              : undefined;

          dispatch({
            type: "restoreConversation",
            conversationId: conversation.id,
            brief: conversation.prompt ?? "",
            clarifyingAnswers: {
              outletTypes: (filters.outletTypes ?? []) as OutletType[],
              geographies: (filters.geographies ?? []) as Geography[],
              focusPublications: filters.focusPublications ?? "",
              competitors: filters.competitors ?? "",
            },
            reporters,
            refinements: conversation.refinements ?? [],
          });
        })
        .catch(() => initializeNewConversation());
    } else {
      initializeNewConversation();
    }
  }, [initialConversationId]);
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
    const refinementText = state.manualRefinementDraft.trim();
    if (!refinementText || !state.conversationId) {
      return;
    }

    const allRefinements = [...state.appliedRefinements, refinementText];

    dispatch({ type: "startRefinement", refinementText });

    const request = buildMatchingSearchInput(state, allRefinements);

    startTransition(async () => {
      const result = await runMatchingSearch(request);

      if (result.status === "success") {
        dispatch({
          type: "refinementSucceeded",
          reporters: result.data.reporters,
          querySummaryText: buildQuerySummaryText(
            result.data.querySummary,
          ),
        });

        return;
      }

      dispatch({
        type: "refinementFailed",
        error: result.message,
      });
    });
  }, [
    state.manualRefinementDraft,
    state.conversationId,
    state.appliedRefinements,
    state.draftBrief,
    state.clarifyingAnswers,
    runMatchingSearch,
  ]);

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
      onPrimaryAction={() => {
        dispatch({ type: "reset" });
        createConversation()
          .then((conversation) => {
            dispatch({
              type: "setConversationId",
              conversationId: conversation.id,
            });
            updateConversationIdInUrl(conversation.id);
          })
          .catch((error) => {
            const message =
              error instanceof Error ? error.message : "Failed to create conversation";
            dispatch({ type: "conversationFailed", error: message });
          });
      }}
      onSecondaryAction={
        state.flowStep === "results" && visibleMatches.length > 0
          ? handleExportCsv
          : undefined
      }
    />
  );

  return (
    <MediaMatchingShell topNavigation={topNavigation}>
      {state.conversationError && (
        <div className="mx-auto mb-4 max-w-3xl rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-800">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium">Conversation not synced</p>
              <p className="mt-1 text-amber-700">{state.conversationError}</p>
            </div>
            <button
              className="shrink-0 text-xs font-semibold uppercase tracking-wider text-amber-900 hover:underline"
              onClick={() => dispatch({ type: "clearConversationError" })}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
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
            isRefining={state.refinementStatus === "pending" || isPending}
          />
        </CarouselSlide>
      </Carousel>
    </MediaMatchingShell>
  );
}

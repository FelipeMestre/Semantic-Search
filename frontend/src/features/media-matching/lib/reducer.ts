import { buildClarifyingSummary, buildSearchCompletedSummary } from "./format";
import { canAccessFlowStep, getFlowStepsThrough } from "./flow";
import { scenarios } from "./mock-data";
import type {
  ClarifyingAnswers,
  FlowStep,
  Geography,
  MediaMatchingState,
  OutletType,
  RefinementOption,
  ReporterMatch,
  ScenarioId,
} from "./types";

export type MediaMatchingAction =
  | { type: "selectScenario"; scenarioId: ScenarioId }
  | { type: "updateBrief"; value: string }
  | { type: "submitBrief" }
  | { type: "toggleOutletType"; value: OutletType }
  | { type: "toggleGeography"; value: Geography }
  | { type: "updateFocusPublications"; value: string }
  | { type: "updateCompetitors"; value: string }
  | { type: "navigateToStep"; step: FlowStep }
  | { type: "startSearch" }
  | {
      type: "searchSucceeded";
      queryKey: string;
      reporters: ReporterMatch[];
      querySummaryText: string;
    }
  | { type: "searchFailed"; error: string }
  | { type: "updateManualRefinementDraft"; value: string }
  | { type: "applyManualRefinement"; applied: RefinementOption["id"][] }
  | { type: "setConversationId"; conversationId: string }
  | {
      type: "restoreConversation";
      conversationId: string;
      brief: string;
      clarifyingAnswers: ClarifyingAnswers;
      reporters?: ReporterMatch[];
    }
  | { type: "reset" };

function filterAvailableOutletTypes(
  outletTypes: OutletType[],
  availableOutletTypeIds: OutletType[],
) {
  return outletTypes.filter((outletType) =>
    availableOutletTypeIds.includes(outletType),
  );
}

function buildInitialState(
  scenarioId: ScenarioId,
  availableOutletTypeIds: OutletType[],
): MediaMatchingState {
  const scenario = scenarios[scenarioId];

  return {
    conversationId: null,
    flowStep: "initial",
    unlockedSteps: ["initial"],
    activeScenarioId: scenarioId,
    draftBrief: scenario.suggestedBrief,
    clarifyingAnswers: {
      outletTypes: filterAvailableOutletTypes(
        [...scenario.defaultOutletTypes],
        availableOutletTypeIds,
      ),
      geographies: [...scenario.defaultGeographies],
      focusPublications: "",
      competitors: "",
    },
    transcript: [],
    activeRefinementIds: [],
    manualRefinementDraft: "",
    searchStatus: "idle",
    searchError: null,
    serverMatches: [],
    lastSuccessfulQueryKey: null,
    resultsAreStale: false,
  };
}

export function createInitialState(availableOutletTypeIds: OutletType[]) {
  return buildInitialState("battery-startup", availableOutletTypeIds);
}

function toggleValue<T extends string>(values: T[], value: T) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function unique<T>(values: T[]) {
  return Array.from(new Set(values));
}

function getBaseFlowTranscript(state: MediaMatchingState) {
  return state.transcript.filter(
    (message) =>
      message.id === "user-brief" || message.id === "assistant-follow-up",
  );
}

function invalidateSearchResults(
  state: MediaMatchingState,
): MediaMatchingState {
  if (state.searchStatus !== "success" && !state.resultsAreStale) {
    return state;
  }

  return {
    ...state,
    unlockedSteps: getFlowStepsThrough("clarifying"),
    searchStatus: "idle",
    searchError: null,
    resultsAreStale: true,
    activeRefinementIds: [],
    manualRefinementDraft: "",
  };
}

function updateClarifyingAnswers(
  state: MediaMatchingState,
  nextAnswers: MediaMatchingState["clarifyingAnswers"],
) {
  if (
    state.clarifyingAnswers.outletTypes === nextAnswers.outletTypes &&
    state.clarifyingAnswers.geographies === nextAnswers.geographies &&
    state.clarifyingAnswers.focusPublications ===
      nextAnswers.focusPublications &&
    state.clarifyingAnswers.competitors === nextAnswers.competitors
  ) {
    return state;
  }

  return invalidateSearchResults({
    ...state,
    clarifyingAnswers: nextAnswers,
  });
}

export function createMediaMatchingReducer(
  availableOutletTypeIds: OutletType[],
) {
  return function mediaMatchingReducer(
    state: MediaMatchingState,
    action: MediaMatchingAction,
  ): MediaMatchingState {
    switch (action.type) {
      case "selectScenario": {
        return buildInitialState(action.scenarioId, availableOutletTypeIds);
      }
      case "updateBrief": {
        if (state.draftBrief === action.value) {
          return state;
        }

        return invalidateSearchResults({
          ...state,
          draftBrief: action.value,
        });
      }
      case "navigateToStep":
        return canAccessFlowStep(state.unlockedSteps, action.step)
          ? { ...state, flowStep: action.step }
          : state;
      case "submitBrief": {
        if (!state.draftBrief.trim()) {
          return state;
        }

        const scenario = scenarios[state.activeScenarioId];

        return {
          ...state,
          flowStep: "clarifying",
          unlockedSteps: getFlowStepsThrough("clarifying"),
          activeRefinementIds: [],
          manualRefinementDraft: "",
          searchError: null,
          transcript: [
            {
              id: "user-brief",
              role: "user",
              content: state.draftBrief.trim(),
              timestampLabel: "User brief · just now",
            },
            {
              id: "assistant-follow-up",
              role: "assistant",
              content: scenario.assistantFollowUp,
              timestampLabel: "AI assistant · just now",
            },
          ],
        };
      }
      case "toggleOutletType":
        return updateClarifyingAnswers(state, {
          ...state.clarifyingAnswers,
          outletTypes: toggleValue(
            state.clarifyingAnswers.outletTypes,
            action.value,
          ),
        });
      case "toggleGeography":
        return updateClarifyingAnswers(state, {
          ...state.clarifyingAnswers,
          geographies: toggleValue(
            state.clarifyingAnswers.geographies,
            action.value,
          ),
        });
      case "updateFocusPublications":
        return updateClarifyingAnswers(state, {
          ...state.clarifyingAnswers,
          focusPublications: action.value,
        });
      case "updateCompetitors":
        return updateClarifyingAnswers(state, {
          ...state.clarifyingAnswers,
          competitors: action.value,
        });
      case "startSearch":
        return {
          ...state,
          searchStatus: "pending",
          searchError: null,
          resultsAreStale: false,
          activeRefinementIds: [],
          manualRefinementDraft: "",
        };
      case "searchSucceeded": {
        const clarifyingSummary = buildClarifyingSummary(
          state.clarifyingAnswers.outletTypes,
          state.clarifyingAnswers.geographies,
          state.clarifyingAnswers.focusPublications,
          state.clarifyingAnswers.competitors,
        );
        const summary = buildSearchCompletedSummary(
          clarifyingSummary,
          action.reporters.length,
          action.querySummaryText,
        );

        return {
          ...state,
          flowStep: "results",
          unlockedSteps: getFlowStepsThrough("results"),
          searchStatus: "success",
          searchError: null,
          serverMatches: action.reporters,
          lastSuccessfulQueryKey: action.queryKey,
          resultsAreStale: false,
          activeRefinementIds: [],
          manualRefinementDraft: "",
          transcript: [
            ...getBaseFlowTranscript(state),
            {
              id: "assistant-summary",
              role: "assistant",
              content: summary,
              timestampLabel: "Analysis synced · just now",
            },
          ],
        };
      }
      case "searchFailed":
        return {
          ...state,
          searchStatus: "error",
          searchError: action.error,
          unlockedSteps: getFlowStepsThrough("clarifying"),
        };
      case "updateManualRefinementDraft":
        return { ...state, manualRefinementDraft: action.value };
      case "applyManualRefinement": {
        const draft = state.manualRefinementDraft.trim();
        if (!draft) {
          return state;
        }

        return {
          ...state,
          manualRefinementDraft: "",
          activeRefinementIds: unique([
            ...state.activeRefinementIds,
            ...action.applied,
          ]),
          transcript: [
            ...state.transcript,
            {
              id: `manual-refinement-${state.transcript.length + 1}`,
              role: "user",
              content: draft,
              timestampLabel: "Refinement · just now",
            },
          ],
        };
      }
      case "setConversationId":
        return { ...state, conversationId: action.conversationId };
      case "restoreConversation": {
        const hasResults =
          action.reporters !== undefined && action.reporters.length > 0;

        if (hasResults) {
          const clarifyingSummary = buildClarifyingSummary(
            action.clarifyingAnswers.outletTypes,
            action.clarifyingAnswers.geographies,
            action.clarifyingAnswers.focusPublications,
            action.clarifyingAnswers.competitors,
          );
          const summary = buildSearchCompletedSummary(
            clarifyingSummary,
            action.reporters!.length,
          );

          return {
            ...state,
            conversationId: action.conversationId,
            draftBrief: action.brief,
            clarifyingAnswers: action.clarifyingAnswers,
            flowStep: "results",
            unlockedSteps: getFlowStepsThrough("results"),
            searchStatus: "success",
            serverMatches: action.reporters!,
            resultsAreStale: false,
            transcript: [
              {
                id: "user-brief",
                role: "user" as const,
                content: action.brief,
                timestampLabel: "User brief · restored",
              },
              {
                id: "assistant-summary",
                role: "assistant" as const,
                content: summary,
                timestampLabel: "Analysis · restored",
              },
            ],
          };
        }

        return {
          ...state,
          conversationId: action.conversationId,
          draftBrief: action.brief,
          clarifyingAnswers: action.clarifyingAnswers,
          flowStep: action.brief.trim() ? "clarifying" : "initial",
          unlockedSteps: action.brief.trim()
            ? getFlowStepsThrough("clarifying")
            : ["initial"],
        };
      }
      case "reset":
        return buildInitialState(
          state.activeScenarioId,
          availableOutletTypeIds,
        );
      default:
        return state;
    }
  };
}

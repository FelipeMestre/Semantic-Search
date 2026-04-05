import { buildClarifyingSummary, buildSearchCompletedSummary } from "./format";
import { canAccessFlowStep, getFlowStepsThrough } from "./flow";
import { scenarios } from "./scenario-config";
import type {
  ClarifyingAnswers,
  FlowStep,
  Geography,
  MediaMatchingState,
  OutletType,
  RefinementId,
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
  | { type: "applyManualRefinement"; applied: RefinementId[] }
  | { type: "startRefinement"; refinementText: string }
  | {
      type: "refinementSucceeded";
      reporters: ReporterMatch[];
      querySummaryText: string;
    }
  | { type: "refinementFailed"; error: string }
  | { type: "setConversationId"; conversationId: string }
  | { type: "conversationFailed"; error: string }
  | { type: "clearConversationError" }
  | {
      type: "restoreConversation";
      conversationId: string;
      brief: string;
      clarifyingAnswers: ClarifyingAnswers;
      reporters?: ReporterMatch[];
      refinements?: string[];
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
    conversationError: null,
    flowStep: "initial",
    unlockedSteps: ["initial"],
    activeScenarioId: scenarioId,
    draftBrief: scenario.suggestedBrief,
    clarifyingAnswers: {
      outletTypes: filterAvailableOutletTypes(
        [...scenario.defaultOutletTypes],
        availableOutletTypeIds,
      ),
      geographies: normalizeSingleSelection([...scenario.defaultGeographies]),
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
    appliedRefinements: [],
    refinementStatus: "idle",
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

function normalizeSingleSelection<T extends string>(values: T[]) {
  const uniqueValues = unique(values);

  return uniqueValues.length > 0 ? [uniqueValues[0] as T] : [];
}

function setSingleValue<T extends string>(values: T[], value: T) {
  return values.length === 1 && values[0] === value ? values : [value];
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
          geographies: setSingleValue(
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
          appliedRefinements: [],
          refinementStatus: "idle",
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
      case "startRefinement": {
        const trimmedRefinement = action.refinementText.trim();
        if (!trimmedRefinement) {
          return state;
        }

        return {
          ...state,
          refinementStatus: "pending",
          manualRefinementDraft: "",
          appliedRefinements: [
            ...state.appliedRefinements,
            trimmedRefinement,
          ],
          transcript: [
            ...state.transcript,
            {
              id: `refinement-${state.appliedRefinements.length + 1}`,
              role: "user",
              content: trimmedRefinement,
              timestampLabel: "Refinement · just now",
            },
          ],
        };
      }
      case "refinementSucceeded": {
        const refinementSummary = buildSearchCompletedSummary(
          buildClarifyingSummary(
            state.clarifyingAnswers.outletTypes,
            state.clarifyingAnswers.geographies,
            state.clarifyingAnswers.focusPublications,
            state.clarifyingAnswers.competitors,
          ),
          action.reporters.length,
          action.querySummaryText,
        );

        return {
          ...state,
          refinementStatus: "success",
          serverMatches: action.reporters,
          searchError: null,
          transcript: [
            ...state.transcript,
            {
              id: `refinement-result-${state.appliedRefinements.length}`,
              role: "assistant",
              content: refinementSummary,
              timestampLabel: "Refined results · just now",
            },
          ],
        };
      }
      case "refinementFailed":
        return {
          ...state,
          refinementStatus: "error",
          searchError: action.error,
        };
      case "setConversationId":
        return { ...state, conversationId: action.conversationId, conversationError: null };
      case "conversationFailed":
        return { ...state, conversationError: action.error };
      case "clearConversationError":
        return { ...state, conversationError: null };
      case "restoreConversation": {
        const hasResults =
          action.reporters !== undefined && action.reporters.length > 0;
        const restoredRefinements = action.refinements ?? [];
        const restoredClarifyingAnswers = {
          ...action.clarifyingAnswers,
          geographies: normalizeSingleSelection(
            action.clarifyingAnswers.geographies,
          ),
        };

        if (hasResults) {
          const clarifyingSummary = buildClarifyingSummary(
            restoredClarifyingAnswers.outletTypes,
            restoredClarifyingAnswers.geographies,
            restoredClarifyingAnswers.focusPublications,
            restoredClarifyingAnswers.competitors,
          );
          const summary = buildSearchCompletedSummary(
            clarifyingSummary,
            action.reporters!.length,
          );

          const refinementTranscriptEntries = restoredRefinements.flatMap(
            (refinement, index) => [
              {
                id: `refinement-${index + 1}`,
                role: "user" as const,
                content: refinement,
                timestampLabel: "Refinement · restored",
              },
            ],
          );

          return {
            ...state,
            conversationId: action.conversationId,
            conversationError: null,
            draftBrief: action.brief,
            clarifyingAnswers: restoredClarifyingAnswers,
            flowStep: "results",
            unlockedSteps: getFlowStepsThrough("results"),
            searchStatus: "success",
            serverMatches: action.reporters!,
            resultsAreStale: false,
            appliedRefinements: restoredRefinements,
            refinementStatus:
              restoredRefinements.length > 0 ? "success" : "idle",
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
              ...refinementTranscriptEntries,
            ],
          };
        }

        return {
          ...state,
          conversationId: action.conversationId,
          conversationError: null,
          draftBrief: action.brief,
          clarifyingAnswers: restoredClarifyingAnswers,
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

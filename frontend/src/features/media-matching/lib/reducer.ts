import { buildClarifyingSummary } from "./format";
import { scenarios } from "./mock-data";
import type {
  Geography,
  MediaMatchingState,
  OutletType,
  RefinementOption,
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
  | { type: "submitClarifying" }
  | { type: "toggleRefinement"; value: RefinementOption["id"] }
  | { type: "updateManualRefinementDraft"; value: string }
  | { type: "applyManualRefinement"; applied: RefinementOption["id"][] }
  | { type: "reset" };

function buildInitialState(scenarioId: ScenarioId): MediaMatchingState {
  const scenario = scenarios[scenarioId];

  return {
    flowStep: "initial",
    activeScenarioId: scenarioId,
    draftBrief: scenario.suggestedBrief,
    clarifyingAnswers: {
      outletTypes: [...scenario.defaultOutletTypes],
      geographies: [...scenario.defaultGeographies],
      focusPublications: "",
      competitors: "",
    },
    transcript: [],
    activeRefinementIds: [],
    manualRefinementDraft: "",
  };
}

export function createInitialState() {
  return buildInitialState("battery-startup");
}

function toggleValue<T extends string>(values: T[], value: T) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function unique<T>(values: T[]) {
  return Array.from(new Set(values));
}

export function mediaMatchingReducer(
  state: MediaMatchingState,
  action: MediaMatchingAction,
): MediaMatchingState {
  switch (action.type) {
    case "selectScenario": {
      const nextScenario = scenarios[action.scenarioId];

      return {
        ...state,
        activeScenarioId: action.scenarioId,
        draftBrief:
          state.flowStep === "initial"
            ? nextScenario.suggestedBrief
            : state.draftBrief,
        clarifyingAnswers:
          state.flowStep === "initial"
            ? {
                outletTypes: [...nextScenario.defaultOutletTypes],
                geographies: [...nextScenario.defaultGeographies],
                focusPublications: "",
                competitors: "",
              }
            : state.clarifyingAnswers,
        activeRefinementIds:
          state.flowStep === "results" ? state.activeRefinementIds : [],
      };
    }
    case "updateBrief":
      return { ...state, draftBrief: action.value };
    case "submitBrief": {
      if (!state.draftBrief.trim()) {
        return state;
      }

      const scenario = scenarios[state.activeScenarioId];

      return {
        ...state,
        flowStep: "clarifying",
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
      return {
        ...state,
        clarifyingAnswers: {
          ...state.clarifyingAnswers,
          outletTypes: toggleValue(
            state.clarifyingAnswers.outletTypes,
            action.value,
          ),
        },
      };
    case "toggleGeography":
      return {
        ...state,
        clarifyingAnswers: {
          ...state.clarifyingAnswers,
          geographies: toggleValue(
            state.clarifyingAnswers.geographies,
            action.value,
          ),
        },
      };
    case "updateFocusPublications":
      return {
        ...state,
        clarifyingAnswers: {
          ...state.clarifyingAnswers,
          focusPublications: action.value,
        },
      };
    case "updateCompetitors":
      return {
        ...state,
        clarifyingAnswers: {
          ...state.clarifyingAnswers,
          competitors: action.value,
        },
      };
    case "submitClarifying": {
      const summary = buildClarifyingSummary(
        state.clarifyingAnswers.outletTypes,
        state.clarifyingAnswers.geographies,
        state.clarifyingAnswers.focusPublications,
        state.clarifyingAnswers.competitors,
      );

      return {
        ...state,
        flowStep: "results",
        transcript: [
          ...state.transcript,
          {
            id: "assistant-summary",
            role: "assistant",
            content: summary,
            timestampLabel: "Analysis synced · just now",
          },
        ],
      };
    }
    case "toggleRefinement":
      return {
        ...state,
        activeRefinementIds: toggleValue(
          state.activeRefinementIds,
          action.value,
        ),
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
    case "reset":
      return buildInitialState(state.activeScenarioId);
    default:
      return state;
  }
}

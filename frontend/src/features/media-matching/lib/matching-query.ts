import type { MatchingSearchInput, MediaMatchingState } from "./types";

function normalizeOptionalValue(value: string) {
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : undefined;
}

export function buildMatchingSearchInput(
  state: MediaMatchingState,
  refinements?: string[],
): MatchingSearchInput {
  return {
    ...(state.conversationId ? { conversationId: state.conversationId } : {}),
    brief: state.draftBrief.trim(),
    outletTypes: [...state.clarifyingAnswers.outletTypes],
    geographies: [...state.clarifyingAnswers.geographies],
    focusPublications: normalizeOptionalValue(
      state.clarifyingAnswers.focusPublications,
    ),
    competitors: normalizeOptionalValue(state.clarifyingAnswers.competitors),
    ...(refinements && refinements.length > 0 ? { refinements } : {}),
  };
}

export function createMatchingSearchKey(input: MatchingSearchInput) {
  return JSON.stringify({
    brief: input.brief.trim(),
    outletTypes: [...input.outletTypes].sort(),
    geographies: [...input.geographies].sort(),
    focusPublications: input.focusPublications?.trim() ?? "",
    competitors: input.competitors?.trim() ?? "",
    refinements: input.refinements ?? [],
  });
}

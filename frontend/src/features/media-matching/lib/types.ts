export type FlowStep = "initial" | "clarifying" | "results";

export type OutletType = string;

export type Geography = "us-only" | "us-eu-uk" | "global";

export interface SelectionOption<T extends string = string> {
  id: T;
  label: string;
}

export type OutletTypeOption = SelectionOption<OutletType>;
export type GeographyOption = SelectionOption<Geography>;

export type ScenarioId = "battery-startup" | "robotics-seed";
export type SearchStatus = "idle" | "pending" | "success" | "error";

export interface StoryBrief {
  title: string;
  text: string;
}

export interface MatchingSearchInput {
  conversationId?: string;
  brief: string;
  outletTypes: OutletType[];
  geographies: Geography[];
  focusPublications?: string;
  competitors?: string;
  refinements?: string[];
}

export interface ReporterScoreBreakdown {
  semanticSimilarityScore: number;
  recencyScore: number;
  outletFitScore: number;
}

export interface ArticleReference {
  id: string;
  title: string;
  outlet: string;
  publishedAt: string;
  href: string;
  description?: string;
  similarityScore?: number;
  recencyScore?: number;
  topics: string[];
}

export interface ContactMethod {
  email: string;
  confidence: number;
  linkedin?: string;
  twitter?: string;
  note?: string;
}

export interface ReporterMatch {
  id: string;
  name: string;
  outlet: string;
  outletTypes: string[];
  countryCode: string | null;
  score: number;
  scoreBreakdown: ReporterScoreBreakdown;
  coveredTopics: string[];
  whyMatched: string[];
  articles: ArticleReference[];
}

export const REFINEMENT_IDS = {
  ONLY_TRADES: "only-trades",
  EXCLUDE_NEWSLETTERS: "exclude-newsletters",
  FAVOR_CLIMATE_TECH: "favor-climate-tech",
  FAVOR_AUTOMATION: "favor-automation",
  INCLUDE_GLOBAL_PRESS: "include-global-press",
  EXCLUDE_HYPE: "exclude-hype",
} as const;

export type RefinementId =
  (typeof REFINEMENT_IDS)[keyof typeof REFINEMENT_IDS];

export interface RefinementOption {
  id: RefinementId;
  label: string;
  hint: string;
  keywords: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestampLabel: string;
}

export interface ClarifyingAnswers {
  outletTypes: OutletType[];
  geographies: Geography[];
  focusPublications: string;
  competitors: string;
}

export interface ScenarioHistoryItem {
  id: string;
  title: string;
  content: string;
}

export interface Scenario {
  id: ScenarioId;
  label: string;
  shortLabel: string;
  headline: string;
  description: string;
  angle: string;
  preferredOutlets: string;
  geographyLabel: string;
  suggestedBrief: string;
  promptHint: string;
  suggestedStarts: string[];
  defaultOutletTypes: OutletType[];
  defaultGeographies: Geography[];
  assistantFollowUp: string;
  activeAnalystNote: string;
  refinementOptions: RefinementOption[];
  matches: ReporterMatch[];
}

export interface MediaMatchingState {
  conversationId: string | null;
  conversationError: string | null;
  flowStep: FlowStep;
  unlockedSteps: FlowStep[];
  activeScenarioId: ScenarioId;
  draftBrief: string;
  clarifyingAnswers: ClarifyingAnswers;
  transcript: ChatMessage[];
  activeRefinementIds: RefinementId[];
  manualRefinementDraft: string;
  searchStatus: SearchStatus;
  searchError: string | null;
  serverMatches: ReporterMatch[];
  lastSuccessfulQueryKey: string | null;
  resultsAreStale: boolean;
  appliedRefinements: string[];
  refinementStatus: SearchStatus;
}

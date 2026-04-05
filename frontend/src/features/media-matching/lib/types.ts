export type FlowStep = "initial" | "clarifying" | "results";

export type OutletType =
  | "national-business-tech"
  | "trade-specialist"
  | "regional"
  | "newsletters"
  | "podcasts";

export type Geography = "us-only" | "us-eu-uk" | "global";

export type ScenarioId = "battery-startup" | "robotics-seed";

export interface StoryBrief {
  title: string;
  text: string;
}

export interface ArticleReference {
  id: string;
  title: string;
  outlet: string;
  publishedAt: string;
  href: string;
  note: string;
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
  title: string;
  outlet: string;
  beat: string;
  outletType: OutletType;
  geographies: Geography[];
  tags: string[];
  score: number;
  whyFit: string[];
  articles: ArticleReference[];
  contact: ContactMethod;
}

export interface RefinementOption {
  id:
    | "only-trades"
    | "exclude-newsletters"
    | "favor-climate-tech"
    | "favor-automation"
    | "include-global-press"
    | "exclude-hype";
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
  history: ScenarioHistoryItem[];
  refinementOptions: RefinementOption[];
  matches: ReporterMatch[];
}

export interface MediaMatchingState {
  flowStep: FlowStep;
  unlockedSteps: FlowStep[];
  activeScenarioId: ScenarioId;
  draftBrief: string;
  clarifyingAnswers: ClarifyingAnswers;
  transcript: ChatMessage[];
  activeRefinementIds: RefinementOption["id"][];
  manualRefinementDraft: string;
}

import type { GeographyOption, Scenario, ScenarioId } from "./types";

export const geographyOptions: readonly GeographyOption[] = [
  { id: "us-only", label: "US only" },
  { id: "us-eu-uk", label: "US + EU/UK" },
  { id: "global", label: "Global" },
] as const;

export const scenarios: Record<ScenarioId, Scenario> = {
  "battery-startup": {
    id: "battery-startup",
    shortLabel: "Battery startup",
    headline: "What are we matching today?",
    description:
      "Input your announcement details. Our AI will analyze recent journalist coverage to find your strongest editorial matches.",
    angle: "Materials breakthrough · climate / EV · US supply chain",
    suggestedBrief:
      "We’re launching a new sustainable lithium extraction technology that reduces water waste by 90% compared to traditional mining. It’s a breakthrough for EV supply chains and green tech investors.",
    promptHint: "Describe your story or announcement…",
    defaultOutletTypes: ["business", "technology"],
    defaultGeographies: ["us-only"],
    assistantFollowUp:
      "Great. To help me narrow this down, what types of outlets and geography are you targeting?",
  },
  "robotics-seed": {
    id: "robotics-seed",
    shortLabel: "Restaurant robotics",
    headline: "What are we matching today?",
    description:
      "Share the fundraising story. We’ll stage a matching flow that turns the brief into a ranked, explainable press shortlist.",
    angle: "Automation · labor · quick-serve operations · Seed fundraising",
    suggestedBrief:
      "We’ve raised a $12M Seed to scale our restaurant robotics platform for quick-serve chains. The product helps operators automate repetitive kitchen tasks, improve throughput, and reduce labor strain.",
    promptHint: "Describe your story or announcement…",
    defaultOutletTypes: ["business", "technology"],
    defaultGeographies: ["us-only"],
    assistantFollowUp:
      "Understood. Tell me which outlet types and geographies should steer the list so I can focus on the right robotics and restaurant-tech reporters.",
  },
};

export function getScenarioList() {
  return Object.values(scenarios);
}

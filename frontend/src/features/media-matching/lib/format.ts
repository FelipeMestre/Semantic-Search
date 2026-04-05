import { formatGeography } from "./geography";
import type { Geography, OutletType, RefinementOption } from "./types";

const outletTypeLabels: Record<string, string> = {
  "national-business-tech": "National business/tech",
  "trade-specialist": "Trade/specialist",
  regional: "Regional",
  newsletters: "Newsletters",
  podcasts: "Podcasts",
};

export function formatOutletType(outletType: OutletType) {
  return outletTypeLabels[outletType] ?? slugToLabel(outletType);
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "2-digit",
  year: "numeric",
});

export function formatDate(value: string) {
  return dateFormatter.format(new Date(value)).toUpperCase();
}

export function formatConfidence(confidence: number) {
  return `${Math.round(confidence * 100)}% confidence`;
}

export function formatScorePercentage(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function slugToLabel(value: string) {
  return value
    .split("-")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

export function buildClarifyingSummary(
  outletTypes: OutletType[],
  geographies: Geography[],
  focusPublications: string,
  competitors: string,
) {
  const segments = [
    `Outlet types: ${outletTypes.length ? outletTypes.map(formatOutletType).join(", ") : "Not specified"}`,
    `Geography: ${geographies.length ? geographies.map(formatGeography).join(", ") : "Not specified"}`,
  ];

  if (focusPublications.trim()) {
    segments.push(`Focus publications: ${focusPublications.trim()}`);
  }

  if (competitors.trim()) {
    segments.push(`Competitors / related announcements: ${competitors.trim()}`);
  }

  return segments.join(" • ");
}

export function buildSearchCompletedSummary(
  clarifyingSummary: string,
  reporterCount: number,
  querySummaryText?: string,
) {
  const segments = [`Generated ${reporterCount} reporter candidates.`];

  if (querySummaryText?.trim()) {
    segments.push(querySummaryText.trim());
  } else {
    segments.push(clarifyingSummary);
  }

  return segments.join(" • ");
}

export function buildManualRefinementAcknowledgement(
  applied: RefinementOption["id"][],
) {
  if (!applied.length) {
    return "Logged your refinement note. I kept the current ranking but saved the note in the conversation history.";
  }

  return `Applied refinement signals: ${applied.map(slugToLabel).join(", ")}. The ranking now reflects those editorial preferences.`;
}

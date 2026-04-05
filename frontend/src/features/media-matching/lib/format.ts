import type { Geography, OutletType, RefinementOption } from "./types";

const outletTypeLabels: Record<OutletType, string> = {
  "national-business-tech": "National business/tech",
  "trade-specialist": "Trade/specialist",
  regional: "Regional",
  newsletters: "Newsletters",
  podcasts: "Podcasts",
};

const geographyLabels: Record<Geography, string> = {
  "us-only": "US only",
  "us-eu-uk": "US + EU/UK",
  global: "Global",
};

export function formatOutletType(outletType: OutletType) {
  return outletTypeLabels[outletType];
}

export function formatGeography(geography: Geography) {
  return geographyLabels[geography];
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
    .format(new Date(value))
    .toUpperCase();
}

export function formatConfidence(confidence: number) {
  return `${Math.round(confidence * 100)}% confidence`;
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

export function buildManualRefinementAcknowledgement(
  applied: RefinementOption["id"][],
) {
  if (!applied.length) {
    return "Logged your refinement note. I kept the current ranking but saved the note in the conversation history.";
  }

  return `Applied refinement signals: ${applied.map(slugToLabel).join(", ")}. The ranking now reflects those editorial preferences.`;
}

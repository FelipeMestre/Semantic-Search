import { buildManualRefinementAcknowledgement } from "./format";
import { scenarios } from "./mock-data";
import type {
  MediaMatchingState,
  RefinementOption,
  ReporterMatch,
  Scenario,
} from "./types";

function tokenize(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function getActiveScenario(state: MediaMatchingState): Scenario {
  return scenarios[state.activeScenarioId];
}

export function getVisibleMatches(
  state: MediaMatchingState,
  scenario: Scenario,
): ReporterMatch[] {
  const publicationTerms = tokenize(state.clarifyingAnswers.focusPublications);

  return scenario.matches
    .filter((match) => {
      if (
        state.clarifyingAnswers.outletTypes.length > 0 &&
        !state.clarifyingAnswers.outletTypes.includes(match.outletType)
      ) {
        return false;
      }

      if (
        state.clarifyingAnswers.geographies.length > 0 &&
        !match.geographies.some((geography) =>
          state.clarifyingAnswers.geographies.includes(geography),
        )
      ) {
        return false;
      }

      if (
        state.activeRefinementIds.includes("only-trades") &&
        match.outletType !== "trade-specialist"
      ) {
        return false;
      }

      if (
        state.activeRefinementIds.includes("exclude-newsletters") &&
        match.outletType === "newsletters"
      ) {
        return false;
      }

      if (
        state.activeRefinementIds.includes("exclude-hype") &&
        match.tags.includes("hype")
      ) {
        return false;
      }

      return true;
    })
    .map((match) => {
      let score = match.score;

      if (
        state.activeRefinementIds.includes("favor-climate-tech") &&
        match.tags.some((tag) =>
          ["climate", "battery", "energy", "supply-chain"].includes(tag),
        )
      ) {
        score += 7;
      }

      if (
        state.activeRefinementIds.includes("favor-automation") &&
        match.tags.some((tag) =>
          ["robotics", "automation", "operations", "restaurant"].includes(tag),
        )
      ) {
        score += 7;
      }

      if (
        state.activeRefinementIds.includes("include-global-press") &&
        match.geographies.some((geography) => geography !== "us-only")
      ) {
        score += 4;
      }

      if (
        publicationTerms.length > 0 &&
        publicationTerms.some((term) =>
          match.outlet.toLowerCase().includes(term),
        )
      ) {
        score += 8;
      }

      return {
        ...match,
        score: Math.min(score, 99),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);
}

export function inferRefinementsFromText(
  value: string,
  scenario: Scenario,
): RefinementOption["id"][] {
  const terms = tokenize(value);

  return scenario.refinementOptions
    .filter((option) =>
      option.keywords.some((keyword) => terms.includes(keyword)),
    )
    .map((option) => option.id);
}

export function buildRefinementAcknowledgement(
  value: string,
  scenario: Scenario,
) {
  const applied = inferRefinementsFromText(value, scenario);

  return {
    applied,
    message: buildManualRefinementAcknowledgement(applied),
  };
}

export function buildEmailString(matches: ReporterMatch[]) {
  return matches.map((match) => match.contact.email).join(", ");
}

function csvEscape(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export function buildCsv(matches: ReporterMatch[]) {
  const header = [
    "Name",
    "Title",
    "Outlet",
    "Beat",
    "Score",
    "Email",
    "Confidence",
    "Top Articles",
  ];

  const rows = matches.map((match) => [
    match.name,
    match.title,
    match.outlet,
    match.beat,
    String(match.score),
    match.contact.email,
    `${Math.round(match.contact.confidence * 100)}%`,
    match.articles.map((article) => article.title).join(" | "),
  ]);

  return [header, ...rows]
    .map((row) => row.map((value) => csvEscape(value)).join(","))
    .join("\n");
}

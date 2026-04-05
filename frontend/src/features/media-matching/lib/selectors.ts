import { matchesGeographySelection } from "./geography";
import { buildManualRefinementAcknowledgement } from "./format";
import { scenarios } from "./mock-data";
import {
  REFINEMENT_IDS,
  type MediaMatchingState,
  type RefinementOption,
  type ReporterMatch,
  type Scenario,
} from "./types";

function tokenize(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function buildReporterSearchText(match: ReporterMatch) {
  return [
    match.name,
    match.outlet,
    ...match.outletTypes,
    match.countryCode,
    ...match.coveredTopics,
    ...match.whyMatched,
    ...match.articles.flatMap((article) => [
      article.title,
      article.description,
      ...article.topics,
    ]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function matchesTopicCluster(match: ReporterMatch, topics: string[]) {
  const normalizedTopics = new Set(
    match.coveredTopics.map((topic) => topic.toLowerCase()),
  );

  return topics.some((topic) => normalizedTopics.has(topic));
}

export function getActiveScenario(state: MediaMatchingState): Scenario {
  return scenarios[state.activeScenarioId];
}

export function getVisibleMatches(state: MediaMatchingState): ReporterMatch[] {
  const publicationTerms = tokenize(state.clarifyingAnswers.focusPublications);

  return state.serverMatches
    .filter((match) => {
      if (
        state.clarifyingAnswers.outletTypes.length > 0 &&
        !match.outletTypes.some((outletType) =>
          state.clarifyingAnswers.outletTypes.includes(outletType),
        )
      ) {
        return false;
      }

      if (
        state.clarifyingAnswers.geographies.length > 0 &&
        !matchesGeographySelection(
          match.countryCode,
          state.clarifyingAnswers.geographies,
        )
      ) {
        return false;
      }

      if (
        state.activeRefinementIds.includes(REFINEMENT_IDS.ONLY_TRADES) &&
        !match.outletTypes.includes("trade-specialist")
      ) {
        return false;
      }

      if (
        state.activeRefinementIds.includes(REFINEMENT_IDS.EXCLUDE_NEWSLETTERS) &&
        match.outletTypes.includes("newsletters")
      ) {
        return false;
      }

      if (state.activeRefinementIds.includes(REFINEMENT_IDS.EXCLUDE_HYPE)) {
        const reporterText = buildReporterSearchText(match);
        const containsHypeKeyword = [
          "hype",
          "buzz",
          "viral",
          "moonshot",
          "disrupt",
        ].some((keyword) => reporterText.includes(keyword));

        if (containsHypeKeyword) {
          return false;
        }
      }

      return true;
    })
    .map((match) => {
      let score = match.score;

      if (
        state.activeRefinementIds.includes(REFINEMENT_IDS.FAVOR_CLIMATE_TECH) &&
        matchesTopicCluster(match, [
          "battery",
          "climate",
          "energy",
          "materials",
          "mobility",
          "supply-chain",
        ])
      ) {
        score += 7;
      }

      if (
        state.activeRefinementIds.includes(REFINEMENT_IDS.FAVOR_AUTOMATION) &&
        matchesTopicCluster(match, [
          "automation",
          "hospitality",
          "labor",
          "operations",
          "restaurant",
          "robotics",
        ])
      ) {
        score += 7;
      }

      if (
        state.activeRefinementIds.includes(REFINEMENT_IDS.INCLUDE_GLOBAL_PRESS) &&
        Boolean(match.countryCode) &&
        match.countryCode !== "US"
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
    .sort((a, b) => b.score - a.score);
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

function csvEscape(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export function buildCsv(matches: ReporterMatch[]) {
  const header = [
    "Reporter",
    "Outlet",
    "Outlet Types",
    "Country Code",
    "Score",
    "Why Matched",
    "Covered Topics",
    "Top Articles",
  ];

  const rows = matches.map((match) => [
    match.name,
    match.outlet,
    match.outletTypes.join(" | "),
    match.countryCode ?? "",
    String(match.score),
    match.whyMatched.join(" | "),
    match.coveredTopics.join(" | "),
    match.articles.map((article) => article.title).join(" | "),
  ]);

  return [header, ...rows]
    .map((row) => row.map((value) => csvEscape(value)).join(","))
    .join("\n");
}

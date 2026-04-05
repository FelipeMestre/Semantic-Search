import type {
  MatchingQuerySummary,
  MatchingReporterApiDto,
  MatchingResponseApiDto,
  MatchingSearchPayload,
} from "@/features/media-matching/lib/matching-contracts";
import type {
  ArticleReference,
  ReporterMatch,
} from "@/features/media-matching/lib/types";

function clampPercentage(value: number) {
  return Math.max(0, Math.min(100, Math.round(value * 100)));
}

function mapArticle(
  article: MatchingReporterApiDto["articles"][number],
): ArticleReference {
  return {
    id: article.url,
    title: article.title,
    outlet: article.outletName,
    publishedAt: article.publishedAt,
    href: article.url,
    description: article.description,
    similarityScore: article.similarityScore,
    recencyScore: article.recencyScore,
    topics: article.topics,
  };
}

function deriveCoveredTopics(
  articles: MatchingReporterApiDto["articles"],
): string[] {
  return Array.from(new Set(articles.flatMap((article) => article.topics)));
}

export function mapReporter(reporter: MatchingReporterApiDto): ReporterMatch {
  return {
    id: reporter.reporterKey,
    name: reporter.reporterName,
    outlet: reporter.outletName,
    outletTypes: reporter.outletTypes,
    countryCode: reporter.countryCode,
    score: clampPercentage(reporter.reporterScore),
    scoreBreakdown: reporter.scoreBreakdown,
    coveredTopics: deriveCoveredTopics(reporter.articles),
    whyMatched: reporter.whyMatched,
    articles: reporter.articles.map(mapArticle),
  };
}

function sanitizeQuerySummary(
  querySummary: MatchingQuerySummary,
): MatchingQuerySummary {
  return {
    brief: querySummary.brief,
    outletTypes: querySummary.outletTypes,
    geographies: querySummary.geographies,
    focusPublications: querySummary.focusPublications,
    competitors: querySummary.competitors,
    refinements: querySummary.refinements,
  };
}

export function mapMatchingResponseToPayload(
  response: MatchingResponseApiDto,
): MatchingSearchPayload {
  return {
    querySummary: sanitizeQuerySummary(response.querySummary),
    reporters: response.reporters.map(mapReporter),
    totalReporters: response.totalReporters,
    totalCandidateArticles: response.totalCandidateArticles,
  };
}

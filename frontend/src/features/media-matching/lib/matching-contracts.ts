import type {
  Geography,
  MatchingSearchInput,
  OutletType,
  ReporterMatch,
  ReporterScoreBreakdown,
} from "./types";

export interface MatchingQuerySummary {
  brief: string;
  outletTypes: OutletType[];
  geographies: Geography[];
  focusPublications?: string;
  competitors?: string;
}

export interface MatchingArticleApiDto {
  url: string;
  title: string;
  outletName: string;
  publishedAt: string;
  description?: string;
  similarityScore: number;
  recencyScore: number;
  topics: string[];
}

export interface MatchingReporterApiDto {
  reporterKey: string;
  reporterName: string;
  outletName: string;
  outletTypes: string[];
  countryCode: string | null;
  reporterScore: number;
  scoreBreakdown: ReporterScoreBreakdown;
  coveredTopics: string[];
  whyMatched: string[];
  articles: MatchingArticleApiDto[];
}

export interface MatchingResponseApiDto {
  querySummary: MatchingQuerySummary;
  reporters: MatchingReporterApiDto[];
  totalReporters: number;
  totalCandidateArticles: number;
}

export interface MatchingSearchPayload {
  querySummary: MatchingQuerySummary;
  reporters: ReporterMatch[];
  totalReporters: number;
  totalCandidateArticles: number;
}

export type MatchingSearchActionResult =
  | {
      status: "success";
      data: MatchingSearchPayload;
    }
  | {
      status: "error";
      message: string;
      code: "config" | "network" | "backend" | "unknown";
    };

export interface MatchingHttpClient {
  search(input: MatchingSearchInput): Promise<MatchingResponseApiDto>;
}

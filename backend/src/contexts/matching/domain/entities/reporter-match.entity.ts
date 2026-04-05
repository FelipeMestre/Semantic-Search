import { MatchedArticle } from './matched-article.entity';

export interface ReporterScoreBreakdown {
  semanticSimilarityScore: number;
  recencyScore: number;
  outletFitScore: number;
  angleCoverageScore: number;
  consistencyScore: number;
}

export class ReporterMatch {
  constructor(
    public readonly reporterKey: string,
    public readonly reporterName: string,
    public readonly outletName: string,
    public readonly outletTypes: string[],
    public readonly countryCode: string | null,
    public readonly reporterScore: number,
    public readonly scoreBreakdown: ReporterScoreBreakdown,
    public readonly coveredTopics: string[],
    public readonly whyMatched: string[],
    public readonly articles: MatchedArticle[],
  ) {}

  withWhyMatched(whyMatched: string[]): ReporterMatch {
    return new ReporterMatch(
      this.reporterKey,
      this.reporterName,
      this.outletName,
      this.outletTypes,
      this.countryCode,
      this.reporterScore,
      this.scoreBreakdown,
      this.coveredTopics,
      whyMatched,
      this.articles,
    );
  }
}

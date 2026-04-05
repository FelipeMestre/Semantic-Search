import type {
  ArticleVectorGeography,
  ArticleVectorOutletType,
} from '../../../../shared/infrastructure/vector-store/contracts/article-vector-metadata.contract';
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
    public readonly outletType: ArticleVectorOutletType,
    public readonly geographies: ArticleVectorGeography[],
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
      this.outletType,
      this.geographies,
      this.reporterScore,
      this.scoreBreakdown,
      this.coveredTopics,
      whyMatched,
      this.articles,
    );
  }
}

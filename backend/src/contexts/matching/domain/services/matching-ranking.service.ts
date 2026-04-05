import { Injectable } from '@nestjs/common';
import {
  MATCHING_ARTICLE_RELEVANCE_WEIGHTS,
  MATCHING_LIMITS,
  MATCHING_RECENCY_SCORES,
  MATCHING_SCORE_WEIGHTS,
  type MatchingOutletType,
} from '../../matching.constants';
import { MatchedArticle } from '../entities/matched-article.entity';
import {
  type ReporterScoreBreakdown,
  ReporterMatch,
} from '../entities/reporter-match.entity';

export interface ReporterArticleCandidate {
  articleKey: string;
  url: string;
  title: string;
  outletName: string;
  outletNormalizedName: string;
  outletTypes: string[];
  countryCode?: string;
  reporterName: string;
  reporterNormalizedName: string;
  description?: string;
  publishedAt: string;
  topics: string[];
  distance: number;
}

interface RankReporterParams {
  requestedOutletTypes: MatchingOutletType[];
  reporterKey: string;
  reporterName: string;
  articles: ReporterArticleCandidate[];
}

@Injectable()
export class MatchingRankingService {
  rankReporter({
    requestedOutletTypes,
    reporterKey,
    reporterName,
    articles,
  }: RankReporterParams): ReporterMatch {
    const rankedArticles = [...articles].sort((left, right) => {
      return (
        this.toSimilarityScore(right.distance) -
          this.toSimilarityScore(left.distance) ||
        Date.parse(right.publishedAt) - Date.parse(left.publishedAt)
      );
    });
    const selectedArticles = rankedArticles.slice(
      0,
      MATCHING_LIMITS.MAX_ARTICLES_PER_REPORTER,
    );
    const primaryArticle = selectedArticles[0] ?? rankedArticles[0];
    const outletTypes = Array.from(
      new Set(selectedArticles.flatMap((article) => article.outletTypes)),
    );
    const countryCode =
      primaryArticle?.countryCode ??
      selectedArticles.find((article) => article.countryCode)?.countryCode ??
      null;
    const outletName = primaryArticle?.outletName ?? '';
    const matchedArticles = selectedArticles.map(
      (article) =>
        new MatchedArticle(
          article.articleKey,
          article.url,
          article.title,
          article.outletName,
          article.publishedAt,
          article.description,
          this.toSimilarityScore(article.distance),
          this.calculateArticleRecencyScore(article.publishedAt),
          article.topics,
        ),
    );

    const scoreBreakdown: ReporterScoreBreakdown = {
      semanticSimilarityScore:
        this.calculateSemanticSimilarityScore(matchedArticles),
      recencyScore: this.calculateRecencyScore(matchedArticles),
      outletFitScore: this.calculateOutletFitScore(
        outletTypes,
        requestedOutletTypes,
      ),
    };

    return new ReporterMatch(
      reporterKey,
      reporterName,
      outletName,
      outletTypes,
      countryCode,
      this.calculateReporterScore(scoreBreakdown),
      scoreBreakdown,
      [],
      matchedArticles,
    );
  }

  calculateArticleRecencyScore(publishedAt: string): number {
    const ageInDays = this.calculateAgeInDays(publishedAt);

    if (ageInDays <= 5) {
      return MATCHING_RECENCY_SCORES.WITHIN_5_DAYS;
    }

    if (ageInDays <= 10) {
      return MATCHING_RECENCY_SCORES.WITHIN_10_DAYS;
    }

    if (ageInDays <= 30) {
      return MATCHING_RECENCY_SCORES.WITHIN_30_DAYS;
    }

    return MATCHING_RECENCY_SCORES.OLDER;
  }

  private calculateReporterScore(breakdown: ReporterScoreBreakdown): number {
    return (
      MATCHING_SCORE_WEIGHTS.SEMANTIC_SIMILARITY *
        breakdown.semanticSimilarityScore +
      MATCHING_SCORE_WEIGHTS.RECENCY * breakdown.recencyScore +
      MATCHING_SCORE_WEIGHTS.OUTLET_FIT * breakdown.outletFitScore
    );
  }

  private calculateSemanticSimilarityScore(articles: MatchedArticle[]): number {
    return this.calculateWeightedAverage(
      articles.map((article) => article.similarityScore),
    );
  }

  private calculateRecencyScore(articles: MatchedArticle[]): number {
    return this.calculateWeightedAverage(
      articles.map((article) => article.recencyScore),
    );
  }

  private calculateOutletFitScore(
    outletTypes: string[],
    requestedOutletTypes: MatchingOutletType[],
  ): number {
    if (requestedOutletTypes.length === 0) {
      return 1;
    }

    return outletTypes.includes(requestedOutletTypes[0]) ? 1 : 0.85;
  }

  private calculateWeightedAverage(values: number[]): number {
    const weights = this.getNormalizedWeights(values.length);

    return values.reduce(
      (total, value, index) => total + value * weights[index],
      0,
    );
  }

  private getNormalizedWeights(valuesCount: number): number[] {
    const weights = MATCHING_ARTICLE_RELEVANCE_WEIGHTS.slice(0, valuesCount);
    const totalWeight = weights.reduce((total, weight) => total + weight, 0);

    return weights.map((weight) => weight / totalWeight);
  }

  private calculateAgeInDays(publishedAt: string): number {
    return Math.max(
      0,
      (Date.now() - Date.parse(publishedAt)) / (1000 * 60 * 60 * 24),
    );
  }

  private toSimilarityScore(distance: number): number {
    return 1 / (1 + distance);
  }
}

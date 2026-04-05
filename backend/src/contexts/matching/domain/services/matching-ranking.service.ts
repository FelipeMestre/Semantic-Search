import { Injectable } from '@nestjs/common';
import type {
  ArticleVectorGeography,
  ArticleVectorOutletType,
} from '../../../../shared/infrastructure/vector-store/contracts/article-vector-metadata.contract';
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
import { BriefTopicExtractionService } from './brief-topic-extraction.service';

export interface ReporterArticleCandidate {
  articleKey: string;
  url: string;
  title: string;
  outletName: string;
  outletNormalizedName: string;
  outletType: ArticleVectorOutletType;
  geographies: ArticleVectorGeography[];
  reporterName: string;
  reporterNormalizedName: string;
  description?: string;
  publishedAt: string;
  topics: string[];
  distance: number;
}

interface RankReporterParams {
  brief: string;
  requestedOutletTypes: MatchingOutletType[];
  reporterKey: string;
  reporterName: string;
  outletName: string;
  outletType: ArticleVectorOutletType;
  geographies: ArticleVectorGeography[];
  articles: ReporterArticleCandidate[];
}

@Injectable()
export class MatchingRankingService {
  constructor(
    private readonly briefTopicExtractionService: BriefTopicExtractionService,
  ) {}

  rankReporter({
    brief,
    requestedOutletTypes,
    reporterKey,
    reporterName,
    outletName,
    outletType,
    geographies,
    articles,
  }: RankReporterParams): ReporterMatch {
    const matchedArticles = articles
      .map(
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
      )
      .sort((left, right) => {
        return (
          right.similarityScore - left.similarityScore ||
          Date.parse(right.publishedAt) - Date.parse(left.publishedAt)
        );
      })
      .slice(0, MATCHING_LIMITS.MAX_ARTICLES_PER_REPORTER);

    const briefTopics = this.briefTopicExtractionService.extractTopics(brief);
    const coveredTopics = Array.from(
      new Set(matchedArticles.flatMap((article) => article.topics)),
    );
    const scoreBreakdown: ReporterScoreBreakdown = {
      semanticSimilarityScore:
        this.calculateSemanticSimilarityScore(matchedArticles),
      recencyScore: this.calculateRecencyScore(matchedArticles),
      outletFitScore: this.calculateOutletFitScore(
        outletType,
        requestedOutletTypes,
      ),
      angleCoverageScore: this.calculateAngleCoverageScore(
        briefTopics,
        coveredTopics,
      ),
      consistencyScore: this.calculateConsistencyScore(matchedArticles),
    };

    return new ReporterMatch(
      reporterKey,
      reporterName,
      outletName,
      outletType,
      geographies,
      this.calculateReporterScore(scoreBreakdown),
      scoreBreakdown,
      coveredTopics,
      [],
      matchedArticles,
    );
  }

  calculateArticleRecencyScore(publishedAt: string): number {
    const ageInDays = this.calculateAgeInDays(publishedAt);

    if (ageInDays <= 30) {
      return MATCHING_RECENCY_SCORES.WITHIN_30_DAYS;
    }

    if (ageInDays <= 90) {
      return MATCHING_RECENCY_SCORES.WITHIN_90_DAYS;
    }

    if (ageInDays <= 180) {
      return MATCHING_RECENCY_SCORES.WITHIN_180_DAYS;
    }

    return MATCHING_RECENCY_SCORES.OLDER;
  }

  private calculateReporterScore(breakdown: ReporterScoreBreakdown): number {
    return (
      MATCHING_SCORE_WEIGHTS.SEMANTIC_SIMILARITY *
        breakdown.semanticSimilarityScore +
      MATCHING_SCORE_WEIGHTS.RECENCY * breakdown.recencyScore +
      MATCHING_SCORE_WEIGHTS.OUTLET_FIT * breakdown.outletFitScore +
      MATCHING_SCORE_WEIGHTS.ANGLE_COVERAGE * breakdown.angleCoverageScore +
      MATCHING_SCORE_WEIGHTS.CONSISTENCY * breakdown.consistencyScore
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
    outletType: ArticleVectorOutletType,
    requestedOutletTypes: MatchingOutletType[],
  ): number {
    if (requestedOutletTypes.length === 0) {
      return 1;
    }

    return requestedOutletTypes[0] === outletType ? 1 : 0.85;
  }

  private calculateAngleCoverageScore(
    briefTopics: string[],
    coveredTopics: string[],
  ): number {
    if (briefTopics.length === 0) {
      return 0;
    }

    const overlappingTopics = briefTopics.filter((topic) =>
      coveredTopics.includes(topic),
    );

    return overlappingTopics.length / briefTopics.length;
  }

  private calculateConsistencyScore(articles: MatchedArticle[]): number {
    const topicSets = articles
      .map((article) => new Set(article.topics))
      .filter((topicSet) => topicSet.size > 0);

    if (topicSets.length === 0) {
      return 0;
    }

    if (topicSets.length === 1) {
      return 1;
    }

    if (topicSets.length === 2) {
      return this.calculateJaccard(topicSets[0], topicSets[1]);
    }

    return (
      0.5 * this.calculateJaccard(topicSets[0], topicSets[1]) +
      0.3 * this.calculateJaccard(topicSets[0], topicSets[2]) +
      0.2 * this.calculateJaccard(topicSets[1], topicSets[2])
    );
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

  private calculateJaccard(left: Set<string>, right: Set<string>): number {
    const union = new Set([...left, ...right]);

    if (union.size === 0) {
      return 0;
    }

    const intersectionSize = Array.from(left).filter((topic) =>
      right.has(topic),
    ).length;

    return intersectionSize / union.size;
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

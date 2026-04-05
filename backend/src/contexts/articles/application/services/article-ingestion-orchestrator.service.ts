import { Inject, Injectable } from '@nestjs/common';
import { FETCH_NEWS_COORDINATOR } from '../../articles.constants';
import type { ArticleIngestionServiceContract } from '../contracts/article-ingestion-service.contract';
import type { FetchNewsCoordinatorContract } from '../contracts/fetch-news-coordinator.contract';
import { IngestArticlesRequestDto } from '../dto/ingest-articles-request.dto';
import type { IngestArticlesProviderResultDto } from '../dto/ingest-articles-provider-result.dto';
import type { IngestArticlesResultDto } from '../dto/ingest-articles-result.dto';
import type {
  FetchArticlesResult,
  FetchedArticle,
} from '../../domain/contracts/fetch-articles.contract';
import { Article } from '../../domain/entities/article.entity';
import { EMBEDDINGS_PROVIDER } from '../../../../shared/infrastructure/embeddings/embeddings.constants';
import type { EmbeddingsProviderContract } from '../../../../shared/infrastructure/embeddings/contracts/embeddings-provider.contract';
import {
  ARTICLE_VECTOR_GEOGRAPHIES,
  ARTICLE_VECTOR_METADATA_FIELDS,
  ARTICLE_VECTOR_OUTLET_TYPES,
  type ArticleVectorGeography,
  type ArticleVectorMetadata,
  type ArticleVectorOutletType,
} from '../../../../shared/infrastructure/vector-store/contracts/article-vector-metadata.contract';
import type { PutVectorItem } from '../../../../shared/infrastructure/vector-store/contracts/put-vectors.contract';
import type { VectorStoreProviderContract } from '../../../../shared/infrastructure/vector-store/contracts/vector-store-provider.contract';
import { VECTOR_STORE_PROVIDER } from '../../../../shared/infrastructure/vector-store/vector-store.constants';
import { normalizeText } from '../../../../shared/utils/text-normalization.util';
import { extractTopicsFromText } from '../../../../shared/utils/topic-extraction.util';

interface IndexableArticle {
  article: Article;
  content: string;
}

const EXPLICIT_OUTLET_TYPE_BY_NAME: Record<string, ArticleVectorOutletType> = {
  bloomberg: ARTICLE_VECTOR_OUTLET_TYPES.NATIONAL_BUSINESS_TECH,
  cipher: ARTICLE_VECTOR_OUTLET_TYPES.NEWSLETTERS,
  heatmap: ARTICLE_VECTOR_OUTLET_TYPES.NEWSLETTERS,
  'financial times': ARTICLE_VECTOR_OUTLET_TYPES.NATIONAL_BUSINESS_TECH,
  'latitude media': ARTICLE_VECTOR_OUTLET_TYPES.TRADE_SPECIALIST,
  reuters: ARTICLE_VECTOR_OUTLET_TYPES.NATIONAL_BUSINESS_TECH,
  'restaurant dive': ARTICLE_VECTOR_OUTLET_TYPES.TRADE_SPECIALIST,
  techcrunch: ARTICLE_VECTOR_OUTLET_TYPES.NATIONAL_BUSINESS_TECH,
  'the information': ARTICLE_VECTOR_OUTLET_TYPES.NATIONAL_BUSINESS_TECH,
  'the robot report': ARTICLE_VECTOR_OUTLET_TYPES.TRADE_SPECIALIST,
  'utility dive': ARTICLE_VECTOR_OUTLET_TYPES.TRADE_SPECIALIST,
  'wall street journal': ARTICLE_VECTOR_OUTLET_TYPES.NATIONAL_BUSINESS_TECH,
};

const EXPLICIT_GEOGRAPHIES_BY_OUTLET: Record<string, ArticleVectorGeography[]> =
  {
    bloomberg: [ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY],
    cipher: [ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY],
    heatmap: [ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY],
    'financial times': [
      ARTICLE_VECTOR_GEOGRAPHIES.US_EU_UK,
      ARTICLE_VECTOR_GEOGRAPHIES.GLOBAL,
    ],
    'latitude media': [
      ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY,
      ARTICLE_VECTOR_GEOGRAPHIES.GLOBAL,
    ],
    reuters: [ARTICLE_VECTOR_GEOGRAPHIES.GLOBAL],
    'restaurant dive': [ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY],
    techcrunch: [
      ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY,
      ARTICLE_VECTOR_GEOGRAPHIES.GLOBAL,
    ],
    'the information': [ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY],
    'the robot report': [
      ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY,
      ARTICLE_VECTOR_GEOGRAPHIES.GLOBAL,
    ],
    'wall street journal': [ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY],
  };

@Injectable()
export class ArticleIngestionOrchestrator implements ArticleIngestionServiceContract {
  constructor(
    @Inject(FETCH_NEWS_COORDINATOR)
    private readonly fetchNewsCoordinator: FetchNewsCoordinatorContract,
    @Inject(EMBEDDINGS_PROVIDER)
    private readonly embeddingsProvider: EmbeddingsProviderContract,
    @Inject(VECTOR_STORE_PROVIDER)
    private readonly vectorStoreProvider: VectorStoreProviderContract,
  ) {}

  async ingestArticles(
    request: IngestArticlesRequestDto,
  ): Promise<IngestArticlesResultDto> {
    const fetchNewsResult = await this.fetchNewsCoordinator.fetchNews({
      from: request.from,
      to: request.to,
      pageSize: request.pageSize,
      pageNumber: request.pageNumber,
      topics: request.topics,
    });

    const articles = fetchNewsResult.providerResults.flatMap((providerResult) =>
      providerResult.articles.map((article) =>
        this.mapFetchedArticleToDomain(article),
      ),
    );

    const indexableArticles = this.extractIndexableArticles(articles);

    if (indexableArticles.length > 0) {
      const embeddingsResult = await this.embeddingsProvider.embedTexts(
        indexableArticles.map(({ content }) => content),
      );

      await this.vectorStoreProvider.putVectors({
        vectors: embeddingsResult.results.map((embeddingResult, index) =>
          this.mapVectorItem(
            indexableArticles[index].article,
            embeddingResult.vector,
          ),
        ),
      });
    }

    return {
      totalResults: this.calculateTotalResults(fetchNewsResult.providerResults),
      providerResults: fetchNewsResult.providerResults.map((providerResult) =>
        this.mapProviderResult(providerResult),
      ),
      articles,
    };
  }

  private calculateTotalResults(
    providerResults: FetchArticlesResult[],
  ): number {
    return providerResults.reduce(
      (totalResults, providerResult) =>
        totalResults + providerResult.totalResults,
      0,
    );
  }

  private mapProviderResult(providerResult: {
    provider: IngestArticlesProviderResultDto['provider'];
    query: string;
    totalResults: number;
  }): IngestArticlesProviderResultDto {
    return {
      provider: providerResult.provider,
      query: providerResult.query,
      totalResults: providerResult.totalResults,
    };
  }

  private mapFetchedArticleToDomain(article: FetchedArticle): Article {
    return new Article(
      article.sourceId,
      article.sourceName,
      article.author,
      article.title,
      article.description,
      article.url,
      article.imageUrl,
      article.publishedAt,
      article.content,
    );
  }

  private extractIndexableArticles(articles: Article[]): IndexableArticle[] {
    return articles
      .map((article) => ({
        article,
        content: article.content?.trim(),
      }))
      .filter(
        (item): item is IndexableArticle =>
          typeof item.content === 'string' &&
          item.content.length > 0 &&
          typeof item.article.author === 'string' &&
          item.article.author.trim().length > 0,
      );
  }

  private mapVectorItem(article: Article, vector: number[]): PutVectorItem {
    return {
      key: article.url,
      vector,
      metadata: this.buildArticleVectorMetadata(article),
    };
  }

  private buildArticleVectorMetadata(article: Article): ArticleVectorMetadata {
    const reporterName = article.author?.trim() ?? '';
    const reporterNormalizedName = normalizeText(reporterName);
    const outletName = article.sourceName.trim();
    const outletNormalizedName = normalizeText(outletName);

    return {
      [ARTICLE_VECTOR_METADATA_FIELDS.URL]: article.url,
      [ARTICLE_VECTOR_METADATA_FIELDS.REPORTER_NAME]: reporterName,
      [ARTICLE_VECTOR_METADATA_FIELDS.REPORTER_NORMALIZED_NAME]:
        reporterNormalizedName,
      [ARTICLE_VECTOR_METADATA_FIELDS.OUTLET_NAME]: outletName,
      [ARTICLE_VECTOR_METADATA_FIELDS.OUTLET_NORMALIZED_NAME]:
        outletNormalizedName,
      [ARTICLE_VECTOR_METADATA_FIELDS.OUTLET_TYPE]:
        this.resolveOutletType(outletNormalizedName),
      [ARTICLE_VECTOR_METADATA_FIELDS.GEOGRAPHIES]: this.resolveGeographies(
        article,
        outletNormalizedName,
      ),
      [ARTICLE_VECTOR_METADATA_FIELDS.TITLE]: article.title,
      [ARTICLE_VECTOR_METADATA_FIELDS.PUBLISHED_AT]: article.publishedAt,
      [ARTICLE_VECTOR_METADATA_FIELDS.TOPICS]: extractTopicsFromText([
        article.title,
        article.description,
        article.content,
      ]),
      ...(article.description
        ? {
            [ARTICLE_VECTOR_METADATA_FIELDS.DESCRIPTION]: article.description,
          }
        : {}),
    };
  }

  private resolveOutletType(
    outletNormalizedName: string,
  ): ArticleVectorOutletType {
    const explicitMatch = EXPLICIT_OUTLET_TYPE_BY_NAME[outletNormalizedName];

    if (explicitMatch) {
      return explicitMatch;
    }

    if (
      outletNormalizedName.includes('newsletter') ||
      outletNormalizedName.includes('brief')
    ) {
      return ARTICLE_VECTOR_OUTLET_TYPES.NEWSLETTERS;
    }

    if (
      outletNormalizedName.includes('podcast') ||
      outletNormalizedName.includes('audio')
    ) {
      return ARTICLE_VECTOR_OUTLET_TYPES.PODCASTS;
    }

    if (
      outletNormalizedName.includes('report') ||
      outletNormalizedName.includes('dive') ||
      outletNormalizedName.includes('industry') ||
      outletNormalizedName.includes('trade')
    ) {
      return ARTICLE_VECTOR_OUTLET_TYPES.TRADE_SPECIALIST;
    }

    if (
      outletNormalizedName.includes('local') ||
      outletNormalizedName.includes('regional')
    ) {
      return ARTICLE_VECTOR_OUTLET_TYPES.REGIONAL;
    }

    return ARTICLE_VECTOR_OUTLET_TYPES.NATIONAL_BUSINESS_TECH;
  }

  private resolveGeographies(
    article: Article,
    outletNormalizedName: string,
  ): ArticleVectorGeography[] {
    const explicitMatch = EXPLICIT_GEOGRAPHIES_BY_OUTLET[outletNormalizedName];

    if (explicitMatch) {
      return explicitMatch;
    }

    const normalizedArticleText = normalizeText(
      [article.sourceName, article.title, article.description, article.content]
        .filter(Boolean)
        .join(' '),
    );

    const geographies = new Set<ArticleVectorGeography>();

    if (
      normalizedArticleText.includes(' global ') ||
      normalizedArticleText.includes(' international ') ||
      normalizedArticleText.includes(' worldwide ')
    ) {
      geographies.add(ARTICLE_VECTOR_GEOGRAPHIES.GLOBAL);
    }

    if (
      normalizedArticleText.includes(' europe ') ||
      normalizedArticleText.includes(' european union ') ||
      normalizedArticleText.includes(' eu ') ||
      normalizedArticleText.includes(' uk ') ||
      normalizedArticleText.includes(' united kingdom ') ||
      normalizedArticleText.includes(' britain ') ||
      normalizedArticleText.includes(' london ')
    ) {
      geographies.add(ARTICLE_VECTOR_GEOGRAPHIES.US_EU_UK);
    }

    if (
      normalizedArticleText.includes(' us ') ||
      normalizedArticleText.includes(' usa ') ||
      normalizedArticleText.includes(' united states ') ||
      geographies.size === 0
    ) {
      geographies.add(ARTICLE_VECTOR_GEOGRAPHIES.US_ONLY);
    }

    return Array.from(geographies);
  }
}

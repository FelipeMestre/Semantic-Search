import { Inject, Injectable } from '@nestjs/common';
import {
  ARTICLE_BATCH_DEDUPLICATION_SERVICE,
  ARTICLE_PREPARATION_SERVICE,
  ARTICLES_PERSISTENCE_SERVICE,
  FETCH_NEWS_COORDINATOR,
} from '../../articles.constants';

import type { EmbeddingsProviderContract } from '../../../../shared/infrastructure/embeddings/contracts/embeddings-provider.contract';
import { EMBEDDINGS_PROVIDER } from '../../../../shared/infrastructure/embeddings/embeddings.constants';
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
import type { FetchArticlesResult } from '../../domain/contracts/fetch-articles.contract';
import type { Article } from '../../domain/entities/article.entity';
import type { ArticleIngestionServiceContract } from '../contracts/article-ingestion-service.contract';
import type { ArticlesBatchDeduplicationServiceContract } from '../contracts/articles-batch-deduplication-service.contract';
import type { ArticlesPersistenceServiceContract } from '../contracts/articles-persistence-service.contract';
import type { FetchNewsCoordinatorContract } from '../contracts/fetch-news-coordinator.contract';
import type { FetchedArticlePreparationServiceContract } from '../contracts/fetched-article-preparation-service.contract';
import type { IngestArticlesProviderResultDto } from '../dto/ingest-articles-provider-result.dto';
import type { IngestArticlesRequestDto } from '../dto/ingest-articles-request.dto';
import type { IngestArticlesResultDto } from '../dto/ingest-articles-result.dto';

@Injectable()
export class ArticleIngestionOrchestrator implements ArticleIngestionServiceContract {
  constructor(
    @Inject(FETCH_NEWS_COORDINATOR)
    private readonly fetchNewsCoordinator: FetchNewsCoordinatorContract,
    @Inject(ARTICLE_PREPARATION_SERVICE)
    private readonly fetchedArticlePreparationService: FetchedArticlePreparationServiceContract,
    @Inject(ARTICLE_BATCH_DEDUPLICATION_SERVICE)
    private readonly articlesBatchDeduplicationService: ArticlesBatchDeduplicationServiceContract,
    @Inject(ARTICLES_PERSISTENCE_SERVICE)
    private readonly articlesPersistenceService: ArticlesPersistenceServiceContract,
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

    const preparedArticles = this.articlesBatchDeduplicationService.deduplicate(
      fetchNewsResult.providerResults.flatMap((providerResult) =>
        providerResult.articles
          .map((article) =>
            this.fetchedArticlePreparationService.prepare(article),
          )
          .filter((article): article is NonNullable<typeof article> =>
            Boolean(article),
          ),
      ),
    );

    const persistedArticles =
      await this.articlesPersistenceService.persistArticles(preparedArticles);

    if (persistedArticles.length > 0) {
      const embeddingsResult = await this.embeddingsProvider.embedTexts(
        persistedArticles.map((article) => article.content as string),
      );

      await this.vectorStoreProvider.putVectors({
        vectors: embeddingsResult.results.map((embeddingResult, index) =>
          this.mapVectorItem(persistedArticles[index], embeddingResult.vector),
        ),
      });
    }

    return {
      totalResults: this.calculateTotalResults(fetchNewsResult.providerResults),
      providerResults: fetchNewsResult.providerResults.map((providerResult) =>
        this.mapProviderResult(providerResult),
      ),
      articles: persistedArticles,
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

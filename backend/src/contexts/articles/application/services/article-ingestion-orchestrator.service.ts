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
  ARTICLE_VECTOR_METADATA_FIELDS,
  type ArticleVectorMetadata,
} from '../../../../shared/infrastructure/vector-store/contracts/article-vector-metadata.contract';
import type { PutVectorItem } from '../../../../shared/infrastructure/vector-store/contracts/put-vectors.contract';
import type { VectorStoreProviderContract } from '../../../../shared/infrastructure/vector-store/contracts/vector-store-provider.contract';
import { VECTOR_STORE_PROVIDER } from '../../../../shared/infrastructure/vector-store/vector-store.constants';
import { normalizeText } from '../../../../shared/utils/text-normalization.util';
import type { FetchArticlesResult } from '../../domain/contracts/fetch-articles.contract';
import type { Article } from '../../domain/entities/article.entity';
import type { ArticleIngestionOrchestratorContract } from '../contracts/article-ingestion-orchestrator.contract';
import type { ArticlesBatchDeduplicationServiceContract } from '../contracts/articles-batch-deduplication-service.contract';
import type { ArticlesPersistenceServiceContract } from '../contracts/articles-persistence-service.contract';
import type { FetchNewsCoordinatorContract } from '../contracts/fetch-news-coordinator.contract';
import type { FetchedArticlePreparationServiceContract } from '../contracts/fetched-article-preparation-service.contract';
import type { IngestArticlesProviderResultDto } from '../dto/ingest-articles-provider-result.dto';
import type { IngestArticlesRequestDto } from '../dto/ingest-articles-request.dto';
import type { IngestArticlesResultDto } from '../dto/ingest-articles-result.dto';

@Injectable()
export class ArticleIngestionOrchestrator implements ArticleIngestionOrchestratorContract {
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

  async ingestArticles(params: {
    request: IngestArticlesRequestDto;
    domains: string[];
  }): Promise<IngestArticlesResultDto> {
    const fetchNewsResult = await this.fetchNewsCoordinator.fetchNews({
      from: params.request.from,
      to: params.request.to,
      pageSize: params.request.pageSize,
      pageNumber: params.request.pageNumber,
      topics: params.request.topics,
      domains: params.domains,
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
    const topics = Array.from(new Set(article.topics));

    return {
      [ARTICLE_VECTOR_METADATA_FIELDS.URL]: article.url,
      [ARTICLE_VECTOR_METADATA_FIELDS.REPORTER_NAME]: reporterName,
      [ARTICLE_VECTOR_METADATA_FIELDS.REPORTER_NORMALIZED_NAME]:
        reporterNormalizedName,
      [ARTICLE_VECTOR_METADATA_FIELDS.OUTLET_NAME]: outletName,
      [ARTICLE_VECTOR_METADATA_FIELDS.OUTLET_NORMALIZED_NAME]:
        article.normalizedSourceName,
      [ARTICLE_VECTOR_METADATA_FIELDS.OUTLET_TYPES]: article.outletTypes,
      [ARTICLE_VECTOR_METADATA_FIELDS.TITLE]: article.title,
      [ARTICLE_VECTOR_METADATA_FIELDS.PUBLISHED_AT]: article.publishedAt,
      [ARTICLE_VECTOR_METADATA_FIELDS.TOPICS]: topics,
      ...(article.countryCode
        ? {
            [ARTICLE_VECTOR_METADATA_FIELDS.COUNTRY_CODE]: article.countryCode,
          }
        : {}),
      ...(article.description
        ? {
            [ARTICLE_VECTOR_METADATA_FIELDS.DESCRIPTION]: article.description,
          }
        : {}),
    };
  }
}

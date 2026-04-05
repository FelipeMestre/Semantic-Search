import { Inject, Injectable } from '@nestjs/common';
import {
  ARTICLE_BATCH_DEDUPLICATION_SERVICE,
  ARTICLE_PREPARATION_SERVICE,
  ARTICLE_VECTOR_STORE_METADATA_FIELDS,
  ARTICLES_PERSISTENCE_SERVICE,
  FETCH_NEWS_COORDINATOR,
} from '../../articles.constants';
import type { ArticleIngestionServiceContract } from '../contracts/article-ingestion-service.contract';
import type { ArticlesBatchDeduplicationServiceContract } from '../contracts/articles-batch-deduplication-service.contract';
import type { ArticlesPersistenceServiceContract } from '../contracts/articles-persistence-service.contract';
import type { FetchNewsCoordinatorContract } from '../contracts/fetch-news-coordinator.contract';
import type { FetchedArticlePreparationServiceContract } from '../contracts/fetched-article-preparation-service.contract';
import type { IngestArticlesRequestDto } from '../dto/ingest-articles-request.dto';
import type { IngestArticlesProviderResultDto } from '../dto/ingest-articles-provider-result.dto';
import type { IngestArticlesResultDto } from '../dto/ingest-articles-result.dto';
import type { FetchArticlesResult } from '../../domain/contracts/fetch-articles.contract';
import type { Article } from '../../domain/entities/article.entity';
import { EMBEDDINGS_PROVIDER } from '../../../../shared/infrastructure/embeddings/embeddings.constants';
import type { EmbeddingsProviderContract } from '../../../../shared/infrastructure/embeddings/contracts/embeddings-provider.contract';
import type { PutVectorItem } from '../../../../shared/infrastructure/vector-store/contracts/put-vectors.contract';
import type { VectorStoreProviderContract } from '../../../../shared/infrastructure/vector-store/contracts/vector-store-provider.contract';
import { VECTOR_STORE_PROVIDER } from '../../../../shared/infrastructure/vector-store/vector-store.constants';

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
      metadata: {
        [ARTICLE_VECTOR_STORE_METADATA_FIELDS.URL]: article.url,
        [ARTICLE_VECTOR_STORE_METADATA_FIELDS.SOURCE_NAME]: article.sourceName,
        [ARTICLE_VECTOR_STORE_METADATA_FIELDS.TITLE]: article.title,
        [ARTICLE_VECTOR_STORE_METADATA_FIELDS.PUBLISHED_AT]:
          article.publishedAt,
        ...(article.author
          ? {
              [ARTICLE_VECTOR_STORE_METADATA_FIELDS.AUTHOR]: article.author,
            }
          : {}),
        ...(article.description
          ? {
              [ARTICLE_VECTOR_STORE_METADATA_FIELDS.DESCRIPTION]:
                article.description,
            }
          : {}),
      },
    };
  }
}

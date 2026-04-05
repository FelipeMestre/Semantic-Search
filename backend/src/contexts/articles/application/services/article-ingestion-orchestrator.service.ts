import { Inject, Injectable } from '@nestjs/common';
import {
  ARTICLE_VECTOR_STORE_METADATA_FIELDS,
  FETCH_NEWS_COORDINATOR,
} from '../../articles.constants';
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
import type { PutVectorItem } from '../../../../shared/infrastructure/vector-store/contracts/put-vectors.contract';
import type { VectorStoreProviderContract } from '../../../../shared/infrastructure/vector-store/contracts/vector-store-provider.contract';
import { VECTOR_STORE_PROVIDER } from '../../../../shared/infrastructure/vector-store/vector-store.constants';

interface IndexableArticle {
  article: Article;
  content: string;
}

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
          typeof item.content === 'string' && item.content.length > 0,
      );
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

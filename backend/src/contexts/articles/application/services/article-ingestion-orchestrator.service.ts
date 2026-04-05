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

@Injectable()
export class ArticleIngestionOrchestrator implements ArticleIngestionServiceContract {
  constructor(
    @Inject(FETCH_NEWS_COORDINATOR)
    private readonly fetchNewsCoordinator: FetchNewsCoordinatorContract,
    @Inject(EMBEDDINGS_PROVIDER)
    private readonly embeddingsProvider: EmbeddingsProviderContract,
  ) {}

  async ingestArticles(
    request: IngestArticlesRequestDto,
  ): Promise<IngestArticlesResultDto> {
    const fetchNewsResult = await this.fetchNewsCoordinator.fetchNews({
      from: request.from,
      to: request.to,
      topics: request.topics,
    });

    const articles = fetchNewsResult.providerResults.flatMap((providerResult) =>
      providerResult.articles.map((article) =>
        this.mapFetchedArticleToDomain(article),
      ),
    );

    const embeddableContents = this.extractEmbeddableContents(articles);

    if (embeddableContents.length > 0) {
      await this.embeddingsProvider.embedTexts(embeddableContents);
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

  private extractEmbeddableContents(articles: Article[]): string[] {
    return articles
      .map((article) => article.content?.trim())
      .filter(
        (content): content is string =>
          typeof content === 'string' && content.length > 0,
      );
  }
}

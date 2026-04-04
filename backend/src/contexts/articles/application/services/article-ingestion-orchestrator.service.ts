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

@Injectable()
export class ArticleIngestionOrchestrator implements ArticleIngestionServiceContract {
  constructor(
    @Inject(FETCH_NEWS_COORDINATOR)
    private readonly fetchNewsCoordinator: FetchNewsCoordinatorContract,
  ) {}

  async ingestArticles(
    request: IngestArticlesRequestDto,
  ): Promise<IngestArticlesResultDto> {
    const fetchNewsResult = await this.fetchNewsCoordinator.fetchNews({
      from: request.from,
      to: request.to,
      topics: request.topics,
    });

    return {
      totalResults: this.calculateTotalResults(fetchNewsResult.providerResults),
      providerResults: fetchNewsResult.providerResults.map((providerResult) =>
        this.mapProviderResult(providerResult),
      ),
      articles: fetchNewsResult.providerResults.flatMap((providerResult) =>
        providerResult.articles.map((article) =>
          this.mapFetchedArticleToDomain(article),
        ),
      ),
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
}

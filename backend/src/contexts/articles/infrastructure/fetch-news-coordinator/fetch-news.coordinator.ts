import { Inject, Injectable } from '@nestjs/common';
import { ARTICLE_PROVIDERS } from '../../articles.constants';
import type {
  FetchNewsCoordinatorContract,
  FetchNewsCoordinatorResult,
} from '../../application/contracts/fetch-news-coordinator.contract';
import type { ArticleProvider } from '../../domain/contracts/article-provider.contract';
import type { FetchArticlesParams } from '../../domain/contracts/fetch-articles.contract';

@Injectable()
export class FetchNewsCoordinator implements FetchNewsCoordinatorContract {
  constructor(
    @Inject(ARTICLE_PROVIDERS)
    private readonly articleProviders: ArticleProvider[],
  ) {}

  async fetchNews(
    params: FetchArticlesParams,
  ): Promise<FetchNewsCoordinatorResult> {
    const providerResults = await Promise.all(
      this.articleProviders.map((articleProvider) =>
        articleProvider.fetchArticles(params),
      ),
    );

    return {
      providerResults,
    };
  }
}

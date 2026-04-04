import type {
  FetchArticlesParams,
  FetchArticlesResult,
} from '../../domain/contracts/fetch-articles.contract';

export interface FetchNewsCoordinatorResult {
  providerResults: FetchArticlesResult[];
}

export interface FetchNewsCoordinatorContract {
  fetchNews(
    params: FetchArticlesParams,
  ): Promise<FetchNewsCoordinatorResult>;
}

import type {
  FetchArticlesParams,
  FetchArticlesResult,
} from './fetch-articles.contract';

export interface ArticleProvider {
  fetchArticles(params: FetchArticlesParams): Promise<FetchArticlesResult>;
}

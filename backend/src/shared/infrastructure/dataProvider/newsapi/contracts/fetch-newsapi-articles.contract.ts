import { NEWSAPI_PROVIDER_NAME } from '../newsapi.constants';

export interface FetchNewsApiArticlesParams {
  from?: string;
  to?: string;
  pageSize?: number;
  pageNumber?: number;
  topics: string[];
  domains?: string[];
}

export interface NewsApiFetchedArticle {
  sourceId: string | null;
  sourceName: string;
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  imageUrl: string | null;
  publishedAt: string;
  content: string | null;
}

export interface FetchNewsApiArticlesResult {
  provider: typeof NEWSAPI_PROVIDER_NAME;
  query: string;
  totalResults: number;
  articles: NewsApiFetchedArticle[];
}

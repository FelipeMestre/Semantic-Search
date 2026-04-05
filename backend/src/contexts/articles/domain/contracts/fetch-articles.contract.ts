import type { ArticleProviderName } from '../../articles.constants';

export interface FetchArticlesParams {
  from?: string;
  to?: string;
  pageSize?: number;
  pageNumber?: number;
  topics: string[];
  domains?: string[];
}

export interface FetchedArticle {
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

export interface FetchArticlesResult {
  provider: ArticleProviderName;
  query: string;
  totalResults: number;
  articles: FetchedArticle[];
}

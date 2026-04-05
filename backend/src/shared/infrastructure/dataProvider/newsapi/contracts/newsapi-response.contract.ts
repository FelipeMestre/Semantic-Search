import { NEWSAPI_RESPONSE_STATUS } from '../newsapi.constants';

export interface NewsApiArticleSource {
  id: string | null;
  name: string;
}

export interface NewsApiArticle {
  source: NewsApiArticleSource;
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string | null;
}

export interface NewsApiSource {
  id: string | null;
  name: string;
  description: string | null;
  url: string;
  category: string;
  language: string;
  country: string;
}

export interface NewsApiEverythingResponse {
  status: typeof NEWSAPI_RESPONSE_STATUS.OK;
  totalResults: number;
  articles: NewsApiArticle[];
}

export interface NewsApiSourcesResponse {
  status: typeof NEWSAPI_RESPONSE_STATUS.OK;
  sources: NewsApiSource[];
}

export interface NewsApiErrorResponse {
  status: typeof NEWSAPI_RESPONSE_STATUS.ERROR;
  code?: string;
  message?: string;
}

export type NewsApiEverythingPayload =
  | NewsApiEverythingResponse
  | NewsApiErrorResponse;

export type NewsApiSourcesPayload =
  | NewsApiSourcesResponse
  | NewsApiErrorResponse;

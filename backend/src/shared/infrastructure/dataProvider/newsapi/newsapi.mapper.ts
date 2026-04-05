import type {
  FetchNewsApiArticlesResult,
  NewsApiFetchedArticle,
} from './contracts/fetch-newsapi-articles.contract';
import type {
  FetchNewsApiSourcesResult,
  NewsApiFetchedSource,
} from './contracts/fetch-newsapi-sources.contract';
import { NEWSAPI_PROVIDER_NAME } from './newsapi.constants';
import type {
  NewsApiArticle,
  NewsApiEverythingResponse,
  NewsApiSource,
  NewsApiSourcesResponse,
} from './contracts/newsapi-response.contract';

function mapNewsApiArticle(article: NewsApiArticle): NewsApiFetchedArticle {
  return {
    sourceId: article.source.id,
    sourceName: article.source.name,
    author: article.author,
    title: article.title,
    description: article.description,
    url: article.url,
    imageUrl: article.urlToImage,
    publishedAt: article.publishedAt,
    content: article.content,
  };
}

function mapNewsApiSource(source: NewsApiSource): NewsApiFetchedSource | null {
  if (!source.id?.trim()) {
    return null;
  }

  return {
    providerSourceId: source.id.trim(),
    name: source.name,
    description: source.description,
    url: source.url,
    category: source.category,
    language: source.language,
    countryCode: source.country,
  };
}

export function mapNewsApiEverythingResponseToContract(params: {
  query: string;
  payload: NewsApiEverythingResponse;
}): FetchNewsApiArticlesResult {
  return {
    provider: NEWSAPI_PROVIDER_NAME,
    query: params.query,
    totalResults: params.payload.totalResults,
    articles: params.payload.articles.map((article) =>
      mapNewsApiArticle(article),
    ),
  };
}

export function mapNewsApiSourcesResponseToContract(
  payload: NewsApiSourcesResponse,
): FetchNewsApiSourcesResult {
  const sources = payload.sources
    .map((source) => mapNewsApiSource(source))
    .filter((source): source is NewsApiFetchedSource => source !== null);

  return {
    provider: NEWSAPI_PROVIDER_NAME,
    totalResults: sources.length,
    sources,
  };
}

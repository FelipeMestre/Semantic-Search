import type {
  FetchArticlesResult,
  FetchedArticle,
} from '../../../domain/contracts/fetch-articles.contract';
import { NEWSAPI_PROVIDER_NAME } from '../../../articles.constants';
import type {
  NewsApiArticle,
  NewsApiEverythingResponse,
} from './contracts/newsapi-response.contract';

function mapNewsApiArticleToContract(article: NewsApiArticle): FetchedArticle {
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

interface MapNewsApiResponseToContractParams {
  query: string;
  payload: NewsApiEverythingResponse;
}

export function mapNewsApiResponseToContract({
  query,
  payload,
}: MapNewsApiResponseToContractParams): FetchArticlesResult {
  return {
    provider: NEWSAPI_PROVIDER_NAME,
    query,
    totalResults: payload.totalResults,
    articles: payload.articles.map((article) =>
      mapNewsApiArticleToContract(article),
    ),
  };
}

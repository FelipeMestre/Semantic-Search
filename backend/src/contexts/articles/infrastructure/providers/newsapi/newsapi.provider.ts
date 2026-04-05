import { Injectable } from '@nestjs/common';
import type { ArticleProvider } from '../../../domain/contracts/article-provider.contract';
import type {
  FetchArticlesParams,
  FetchArticlesResult,
} from '../../../domain/contracts/fetch-articles.contract';
import { NewsApiClient } from './newsapi.client';
import { mapNewsApiResponseToContract } from './newsapi.mapper';

@Injectable()
export class NewsApiProvider implements ArticleProvider {
  constructor(private readonly newsApiClient: NewsApiClient) {}

  async fetchArticles(
    params: FetchArticlesParams,
  ): Promise<FetchArticlesResult> {
    const { query, payload } = await this.newsApiClient.getEverything(params);

    return mapNewsApiResponseToContract({
      query,
      payload,
    });
  }
}

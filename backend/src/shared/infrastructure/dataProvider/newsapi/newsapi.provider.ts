import { Injectable } from '@nestjs/common';
import type {
  FetchNewsApiArticlesParams,
  FetchNewsApiArticlesResult,
} from './contracts/fetch-newsapi-articles.contract';
import type {
  FetchNewsApiSourcesParams,
  FetchNewsApiSourcesResult,
} from './contracts/fetch-newsapi-sources.contract';
import { NewsApiClient } from './newsapi.client';
import {
  mapNewsApiEverythingResponseToContract,
  mapNewsApiSourcesResponseToContract,
} from './newsapi.mapper';
import { NEWSAPI_PROVIDER_NAME } from './newsapi.constants';

@Injectable()
export class NewsApiProvider {
  readonly name = NEWSAPI_PROVIDER_NAME;

  constructor(private readonly newsApiClient: NewsApiClient) {}

  async fetchArticles(
    params: FetchNewsApiArticlesParams,
  ): Promise<FetchNewsApiArticlesResult> {
    const { query, payload } = await this.newsApiClient.getEverything(params);

    return mapNewsApiEverythingResponseToContract({
      query,
      payload,
    });
  }

  async fetchSources(
    params: FetchNewsApiSourcesParams,
  ): Promise<FetchNewsApiSourcesResult> {
    const payload = await this.newsApiClient.getSources(params);

    return mapNewsApiSourcesResponseToContract(payload);
  }
}

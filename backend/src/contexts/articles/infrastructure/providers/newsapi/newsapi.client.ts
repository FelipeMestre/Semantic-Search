import { BadGatewayException, Injectable } from '@nestjs/common';
import type { FetchArticlesParams } from '../../../domain/contracts/fetch-articles.contract';
import { getNewsApiApiKey } from './newsapi.auth';
import {
  NEWSAPI_ENDPOINTS,
  NEWSAPI_ERROR_MESSAGES,
  NEWSAPI_QUERY_PARAMS,
  NEWSAPI_QUERY_TOKENS,
  NEWSAPI_RESPONSE_STATUS,
  NEWSAPI_SORT_OPTIONS,
} from '../../../articles.constants';
import type {
  NewsApiErrorResponse,
  NewsApiEverythingResponse,
  NewsApiResponse,
} from './contracts/newsapi-response.contract';

interface NewsApiClientResult {
  query: string;
  payload: NewsApiEverythingResponse;
}

@Injectable()
export class NewsApiClient {
  async getEverything(
    params: FetchArticlesParams,
  ): Promise<NewsApiClientResult> {
    const query = this.buildQuery(params.topics);
    const apiKey = getNewsApiApiKey();
    const url = new URL(NEWSAPI_ENDPOINTS.EVERYTHING);
    const searchParams = new URLSearchParams({
      [NEWSAPI_QUERY_PARAMS.QUERY]: query,
      [NEWSAPI_QUERY_PARAMS.SORT_BY]: NEWSAPI_SORT_OPTIONS.POPULARITY,
      [NEWSAPI_QUERY_PARAMS.API_KEY]: apiKey,
    });

    if (params.from) {
      searchParams.set(NEWSAPI_QUERY_PARAMS.FROM, params.from);
    }

    if (params.to) {
      searchParams.set(NEWSAPI_QUERY_PARAMS.TO, params.to);
    }

    if (params.pageSize !== undefined) {
      searchParams.set(
        NEWSAPI_QUERY_PARAMS.PAGE_SIZE,
        params.pageSize.toString(),
      );
    }

    if (params.pageNumber !== undefined) {
      searchParams.set(NEWSAPI_QUERY_PARAMS.PAGE, params.pageNumber.toString());
    }

    url.search = searchParams.toString();

    const response = await fetch(url);

    let payload: NewsApiResponse;

    try {
      payload = (await response.json()) as NewsApiResponse;
    } catch {
      throw new BadGatewayException(
        NEWSAPI_ERROR_MESSAGES.INVALID_JSON_RESPONSE,
      );
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `${NEWSAPI_ERROR_MESSAGES.REQUEST_FAILED_PREFIX} (${response.status}): ${this.extractErrorMessage(
          payload,
        )}`,
      );
    }

    if (payload.status !== NEWSAPI_RESPONSE_STATUS.OK) {
      throw new BadGatewayException(
        `${NEWSAPI_ERROR_MESSAGES.ERROR_RESPONSE_PREFIX}: ${this.extractErrorMessage(
          payload,
        )}`,
      );
    }

    return {
      query,
      payload: payload,
    };
  }

  private buildQuery(topics: string[]): string {
    const wrappedTopics = topics.map(
      (topic) =>
        `${NEWSAPI_QUERY_TOKENS.TOPIC_QUOTE}${topic}${NEWSAPI_QUERY_TOKENS.TOPIC_QUOTE}`,
    );

    return `${NEWSAPI_QUERY_TOKENS.OPEN_GROUP}${wrappedTopics.join(NEWSAPI_QUERY_TOKENS.TOPIC_SEPARATOR)}${NEWSAPI_QUERY_TOKENS.CLOSE_GROUP}`;
  }

  private extractErrorMessage(payload: NewsApiResponse): string {
    if (this.isErrorResponse(payload)) {
      return (
        payload.message ??
        payload.code ??
        NEWSAPI_ERROR_MESSAGES.UNEXPECTED_UPSTREAM_ERROR
      );
    }

    return NEWSAPI_ERROR_MESSAGES.UNEXPECTED_UPSTREAM_ERROR;
  }

  private isErrorResponse(
    payload: NewsApiResponse,
  ): payload is NewsApiErrorResponse {
    return payload.status === NEWSAPI_RESPONSE_STATUS.ERROR;
  }
}

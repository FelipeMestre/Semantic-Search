import { BadGatewayException, Inject, Injectable } from '@nestjs/common';
import type { FetchNewsApiArticlesParams } from './contracts/fetch-newsapi-articles.contract';
import type { FetchNewsApiSourcesParams } from './contracts/fetch-newsapi-sources.contract';
import { getNewsApiApiKey } from './newsapi.auth';
import {
  NEWSAPI_DEFAULTS,
  NEWSAPI_ENDPOINTS,
  NEWSAPI_ERROR_MESSAGES,
  NEWSAPI_QUERY_PARAMS,
  NEWSAPI_QUERY_TOKENS,
  NEWSAPI_RESPONSE_STATUS,
} from './newsapi.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import {
  INFRASTRUCTURE_LOGGER,
  LOGGING_MODULE_NAMES,
  LOGGING_OPERATIONS,
  LOGGING_STATUSES,
} from '../../logging/logging.constants';
import type {
  NewsApiErrorResponse,
  NewsApiEverythingPayload,
  NewsApiEverythingResponse,
  NewsApiSourcesPayload,
  NewsApiSourcesResponse,
} from './contracts/newsapi-response.contract';

interface NewsApiEverythingClientResult {
  query: string;
  payload: NewsApiEverythingResponse;
}

@Injectable()
export class NewsApiClient {
  constructor(
    @Inject(INFRASTRUCTURE_LOGGER)
    private readonly infrastructureLogger: InfrastructureLoggerContract,
  ) {}

  async getEverything(
    params: FetchNewsApiArticlesParams,
  ): Promise<NewsApiEverythingClientResult> {
    const query = this.buildQuery(params.topics);
    const apiKey = getNewsApiApiKey();
    const url = new URL(NEWSAPI_ENDPOINTS.EVERYTHING);
    const searchParams = new URLSearchParams({
      [NEWSAPI_QUERY_PARAMS.QUERY]: query,
      [NEWSAPI_QUERY_PARAMS.API_KEY]: apiKey,
      [NEWSAPI_QUERY_PARAMS.LANGUAGE]: NEWSAPI_DEFAULTS.ARTICLE_LANGUAGE,
    });

    if (params.from !== undefined) {
      searchParams.set(NEWSAPI_QUERY_PARAMS.FROM, params.from);
    }

    if (params.to !== undefined) {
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

    if (params.domains !== undefined && params.domains.length > 0) {
      searchParams.set(
        NEWSAPI_QUERY_PARAMS.DOMAINS,
        Array.from(
          new Set(
            params.domains
              .map((domain) => domain.trim().toLowerCase())
              .filter((domain) => domain.length > 0),
          ),
        ).join(','),
      );
    }

    url.search = searchParams.toString();

    const payload = await this.readPayload<NewsApiEverythingPayload>(url);

    if (!this.isOkResponse(payload)) {
      throw new BadGatewayException(
        `${NEWSAPI_ERROR_MESSAGES.ERROR_RESPONSE_PREFIX}: ${this.extractErrorMessage(payload)}`,
      );
    }

    this.logEverythingResponse(url, query, payload);

    return {
      query,
      payload,
    };
  }

  async getSources(
    params: FetchNewsApiSourcesParams,
  ): Promise<NewsApiSourcesResponse> {
    const apiKey = getNewsApiApiKey();
    const url = new URL(NEWSAPI_ENDPOINTS.SOURCES);
    const searchParams = new URLSearchParams({
      [NEWSAPI_QUERY_PARAMS.API_KEY]: apiKey,
      [NEWSAPI_QUERY_PARAMS.LANGUAGE]: NEWSAPI_DEFAULTS.ARTICLE_LANGUAGE,
    });

    if (params.category !== undefined) {
      searchParams.set(NEWSAPI_QUERY_PARAMS.CATEGORY, params.category);
    }

    if (params.country !== undefined) {
      searchParams.set(NEWSAPI_QUERY_PARAMS.COUNTRY, params.country);
    }

    url.search = searchParams.toString();

    const payload = await this.readPayload<NewsApiSourcesPayload>(url);

    if (!this.isOkResponse(payload)) {
      throw new BadGatewayException(
        `${NEWSAPI_ERROR_MESSAGES.ERROR_RESPONSE_PREFIX}: ${this.extractErrorMessage(payload)}`,
      );
    }

    this.logSourcesResponse(url, payload);

    return payload;
  }

  private buildQuery(topics: string[]): string {
    const wrappedTopics = topics.map(
      (topic) =>
        `${NEWSAPI_QUERY_TOKENS.TOPIC_QUOTE}${topic}${NEWSAPI_QUERY_TOKENS.TOPIC_QUOTE}`,
    );

    return `${NEWSAPI_QUERY_TOKENS.OPEN_GROUP}${wrappedTopics.join(
      NEWSAPI_QUERY_TOKENS.TOPIC_SEPARATOR,
    )}${NEWSAPI_QUERY_TOKENS.CLOSE_GROUP}`;
  }

  private async readPayload<TPayload extends { status: string }>(
    url: URL,
  ): Promise<TPayload> {
    const response = await fetch(url);

    let payload: TPayload;

    try {
      payload = (await response.json()) as TPayload;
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

    return payload;
  }

  private extractErrorMessage(payload: { status: string } | undefined): string {
    if (payload && this.isErrorResponse(payload)) {
      return (
        payload.message ??
        payload.code ??
        NEWSAPI_ERROR_MESSAGES.UNEXPECTED_UPSTREAM_ERROR
      );
    }

    return NEWSAPI_ERROR_MESSAGES.UNEXPECTED_UPSTREAM_ERROR;
  }

  private isErrorResponse(payload: {
    status: string;
  }): payload is NewsApiErrorResponse {
    return payload.status === NEWSAPI_RESPONSE_STATUS.ERROR;
  }

  private isOkResponse<TPayload extends { status: string }>(
    payload: TPayload,
  ): payload is Exclude<TPayload, NewsApiErrorResponse> {
    return payload.status === NEWSAPI_RESPONSE_STATUS.OK;
  }

  private logEverythingResponse(
    url: URL,
    query: string,
    payload: NewsApiEverythingResponse,
  ): void {
    this.infrastructureLogger.info({
      module: LOGGING_MODULE_NAMES.DATA_PROVIDER,
      operation: LOGGING_OPERATIONS.FETCH_EVERYTHING,
      entity: 'newsapi-response',
      status: LOGGING_STATUSES.SUCCEEDED,
      metadata: {
        provider: 'newsapi',
        endpoint: NEWSAPI_ENDPOINTS.EVERYTHING,
        requestUrl: this.sanitizeUrlForLogging(url),
        query,
        totalResults: payload.totalResults,
        returnedArticles: payload.articles.length,
        payload,
      },
      message: 'Received everything payload from NewsAPI.',
    });
  }

  private logSourcesResponse(url: URL, payload: NewsApiSourcesResponse): void {
    this.infrastructureLogger.info({
      module: LOGGING_MODULE_NAMES.DATA_PROVIDER,
      operation: LOGGING_OPERATIONS.FETCH_SOURCES,
      entity: 'newsapi-response',
      status: LOGGING_STATUSES.SUCCEEDED,
      metadata: {
        provider: 'newsapi',
        endpoint: NEWSAPI_ENDPOINTS.SOURCES,
        requestUrl: this.sanitizeUrlForLogging(url),
        totalResults: payload.sources.length,
        payload,
      },
      message: 'Received sources payload from NewsAPI.',
    });
  }

  private sanitizeUrlForLogging(url: URL): string {
    const sanitizedUrl = new URL(url.toString());
    sanitizedUrl.searchParams.delete(NEWSAPI_QUERY_PARAMS.API_KEY);
    return sanitizedUrl.toString();
  }
}

export const ARTICLE_PROVIDERS_TOKEN_DESCRIPTION = 'ARTICLE_PROVIDERS';

export const ARTICLE_PROVIDERS = Symbol(ARTICLE_PROVIDERS_TOKEN_DESCRIPTION);

export const FETCH_NEWS_COORDINATOR_TOKEN_DESCRIPTION =
  'FETCH_NEWS_COORDINATOR';

export const FETCH_NEWS_COORDINATOR = Symbol(
  FETCH_NEWS_COORDINATOR_TOKEN_DESCRIPTION,
);

export const ARTICLE_INGESTION_SERVICE_TOKEN_DESCRIPTION =
  'ARTICLE_INGESTION_SERVICE';

export const ARTICLE_INGESTION_SERVICE = Symbol(
  ARTICLE_INGESTION_SERVICE_TOKEN_DESCRIPTION,
);

export const INGEST_ARTICLES_REQUEST_VALIDATOR_TOKEN_DESCRIPTION =
  'INGEST_ARTICLES_REQUEST_VALIDATOR';

export const INGEST_ARTICLES_REQUEST_VALIDATOR = Symbol(
  INGEST_ARTICLES_REQUEST_VALIDATOR_TOKEN_DESCRIPTION,
);

export const ARTICLE_PROVIDER_NAMES = {
  NEWSAPI: 'newsapi',
} as const;

export type ArticleProviderName =
  (typeof ARTICLE_PROVIDER_NAMES)[keyof typeof ARTICLE_PROVIDER_NAMES];

export const INGEST_ARTICLES_DATE_FIELDS = {
  FROM: 'from',
  TO: 'to',
} as const;

export type IngestArticlesDateField =
  (typeof INGEST_ARTICLES_DATE_FIELDS)[keyof typeof INGEST_ARTICLES_DATE_FIELDS];

export const INGEST_ARTICLES_VALIDATION_PATTERNS = {
  ISO_8601_DATE_OR_DATETIME:
    /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+\-]\d{2}:\d{2})?)?$/,
  TIMEZONE_SUFFIX: /(?:Z|[+\-]\d{2}:\d{2})$/,
} as const;

export const INGEST_ARTICLES_DATE_TOKENS = {
  DATE_TIME_SEPARATOR: 'T',
  DATE_SEPARATOR: '-',
  TIME_SEPARATOR: ':',
  FRACTION_SEPARATOR: '.',
} as const;

export const INGEST_ARTICLES_DATE_NUMBERS = {
  MIN_TIME_VALUE: 0,
  MAX_HOURS: 23,
  MAX_MINUTES: 59,
  MAX_SECONDS: 59,
  MONTH_OFFSET: 1,
} as const;

export const INGEST_ARTICLES_DATE_VALIDATION_MESSAGES = {
  invalidIso8601DateOrDatetime: (fieldName: IngestArticlesDateField): string =>
    `${fieldName} must be a valid ISO 8601 date or datetime (e.g. 2026-04-04 or 2026-04-04T18:10:56)`,
  invalidCalendarDate: (fieldName: IngestArticlesDateField): string =>
    `${fieldName} must contain a real calendar date in ISO 8601 format`,
  invalidTime: (fieldName: IngestArticlesDateField): string =>
    `${fieldName} must contain a valid time in ISO 8601 format`,
} as const;

export const INGEST_ARTICLES_PAGINATION_FIELDS = {
  PAGE_SIZE: 'pageSize',
  PAGE_NUMBER: 'pageNumber',
} as const;

export type IngestArticlesPaginationField =
  (typeof INGEST_ARTICLES_PAGINATION_FIELDS)[keyof typeof INGEST_ARTICLES_PAGINATION_FIELDS];

export const INGEST_ARTICLES_PAGINATION_NUMBERS = {
  MIN_PAGE_NUMBER: 1,
  MIN_PAGE_SIZE: 1,
  MAX_PAGE_SIZE: 100,
} as const;

export const INGEST_ARTICLES_PAGINATION_VALIDATION_MESSAGES = {
  invalidPositiveInteger: (fieldName: IngestArticlesPaginationField): string =>
    `${fieldName} must be a positive integer`,
  invalidPageSizeRange: (fieldName: IngestArticlesPaginationField): string =>
    `${fieldName} must be between 1 and 100`,
} as const;

export const ARTICLE_VECTOR_STORE_METADATA_FIELDS = {
  URL: 'url',
  SOURCE_NAME: 'sourceName',
  AUTHOR: 'author',
  TITLE: 'title',
  PUBLISHED_AT: 'publishedAt',
  DESCRIPTION: 'description',
} as const;

export const ARTICLES_HTTP_ROUTES = {
  ROOT: 'articles',
  INGEST: 'ingest',
} as const;

export const NEWSAPI_PROVIDER_NAME = ARTICLE_PROVIDER_NAMES.NEWSAPI;

export const NEWSAPI_ENVIRONMENT_VARIABLES = {
  API_KEY: 'NEWSAPI_API_KEY',
} as const;

export const NEWSAPI_ENDPOINTS = {
  EVERYTHING: 'https://newsapi.org/v2/everything',
} as const;

export const NEWSAPI_QUERY_PARAMS = {
  QUERY: 'q',
  SORT_BY: 'sortBy',
  API_KEY: 'apiKey',
  FROM: 'from',
  TO: 'to',
  PAGE_SIZE: 'pageSize',
  PAGE: 'page',
} as const;

export const NEWSAPI_SORT_OPTIONS = {
  POPULARITY: 'popularity',
} as const;

export const NEWSAPI_QUERY_TOKENS = {
  TOPIC_QUOTE: '"',
  TOPIC_SEPARATOR: ' OR ',
  OPEN_GROUP: '(',
  CLOSE_GROUP: ')',
} as const;

export const NEWSAPI_RESPONSE_STATUS = {
  OK: 'ok',
  ERROR: 'error',
} as const;

export const NEWSAPI_ERROR_MESSAGES = {
  MISSING_API_KEY: `Missing ${NEWSAPI_ENVIRONMENT_VARIABLES.API_KEY} environment variable`,
  INVALID_JSON_RESPONSE: 'NewsAPI returned an invalid JSON response',
  REQUEST_FAILED_PREFIX: 'NewsAPI request failed',
  ERROR_RESPONSE_PREFIX: 'NewsAPI returned an error response',
  UNEXPECTED_UPSTREAM_ERROR: 'Unexpected upstream error',
} as const;

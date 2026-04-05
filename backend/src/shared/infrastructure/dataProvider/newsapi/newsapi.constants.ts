export const NEWSAPI_PROVIDER_NAME = 'newsapi';

export const NEWSAPI_ENVIRONMENT_VARIABLES = {
  API_KEY: 'NEWSAPI_API_KEY',
} as const;

export const NEWSAPI_ENDPOINTS = {
  EVERYTHING: 'https://newsapi.org/v2/everything',
  SOURCES: 'https://newsapi.org/v2/top-headlines/sources',
} as const;

export const NEWSAPI_QUERY_PARAMS = {
  QUERY: 'q',
  API_KEY: 'apiKey',
  FROM: 'from',
  TO: 'to',
  PAGE_SIZE: 'pageSize',
  PAGE: 'page',
  LANGUAGE: 'language',
  CATEGORY: 'category',
  COUNTRY: 'country',
  DOMAINS: 'domains',
} as const;

export const NEWSAPI_DEFAULTS = {
  ARTICLE_LANGUAGE: 'en',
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
  MISSING_API_KEY:
    'NEWSAPI_API_KEY environment variable is required to call NewsAPI.',
  INVALID_JSON_RESPONSE: 'NewsAPI returned an invalid JSON response.',
  REQUEST_FAILED_PREFIX: 'NewsAPI request failed',
  ERROR_RESPONSE_PREFIX: 'NewsAPI returned an error response',
  UNEXPECTED_UPSTREAM_ERROR: 'Unexpected NewsAPI error',
} as const;

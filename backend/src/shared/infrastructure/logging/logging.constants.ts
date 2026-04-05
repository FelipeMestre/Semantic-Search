export const INFRASTRUCTURE_LOGGER = Symbol('INFRASTRUCTURE_LOGGER');

export const LOGGING_ENVIRONMENT_VARIABLES = {
  FILE_PATH: 'LOGGING_FILE_PATH',
} as const;

export const LOGGING_DEFAULTS = {
  FILE_PATH: 'logs/infrastructure.log',
} as const;

export const LOGGING_LEVELS = {
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
} as const;

export const LOGGING_MODULE_NAMES = {
  DATABASE: 'database',
  VECTOR_STORE: 'vector-store',
  ARTICLES: 'articles',
  DATA_PROVIDER: 'data-provider',
} as const;

export const LOGGING_OPERATIONS = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  PUT_VECTORS: 'put-vectors',
  QUERY_VECTORS: 'query-vectors',
  FETCH_EVERYTHING: 'fetch-everything',
  FETCH_TOP_HEADLINES: 'fetch-top-headlines',
  FETCH_SOURCES: 'fetch-sources',
  SKIP_DUPLICATE_ARTICLES: 'skip-duplicate-articles',
  SKIP_UNINDEXABLE_ARTICLES: 'skip-unindexable-articles',
} as const;

export const LOGGING_STATUSES = {
  STARTED: 'started',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
  SKIPPED: 'skipped',
} as const;

export const LOGGING_MODULE_ERROR_MESSAGES = {
  MULTIPLE_REGISTRATIONS:
    'LoggingModule.forRoot() can only be called once in the application root.',
} as const;

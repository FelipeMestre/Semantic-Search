import { NEWSAPI_PROVIDER_NAME } from '../../shared/infrastructure/dataProvider/newsapi/newsapi.constants';

export const SOURCE_PROVIDERS = Symbol('SOURCE_PROVIDERS');
export const FETCH_SOURCES_COORDINATOR = Symbol('FETCH_SOURCES_COORDINATOR');
export const SOURCES_INGESTION_SERVICE = Symbol('SOURCES_INGESTION_SERVICE');
export const INGEST_SOURCES_REQUEST_VALIDATOR = Symbol(
  'INGEST_SOURCES_REQUEST_VALIDATOR',
);
export const SOURCES_CATALOG_SERVICE = Symbol('SOURCES_CATALOG_SERVICE');
export const SOURCES_PERSISTENCE_SERVICE = Symbol(
  'SOURCES_PERSISTENCE_SERVICE',
);

export const SOURCE_PROVIDER_NAMES = {
  NEWSAPI: NEWSAPI_PROVIDER_NAME,
} as const;

export type SourceProviderName =
  (typeof SOURCE_PROVIDER_NAMES)[keyof typeof SOURCE_PROVIDER_NAMES];

export const SOURCES_HTTP_ROUTES = {
  ROOT: 'sources',
  INGEST: 'ingest',
  CATEGORIES: 'categories',
  COUNTRIES: 'countries',
} as const;

export const SOURCES_VALIDATION_MESSAGES = {
  providersMustBeArray: 'providers must be an array of provider names',
  invalidProvider: (value: string): string =>
    `providers contains an invalid value: ${value}`,
  categoryMustBeString: 'category must be a non-empty string when provided',
  categoriesMustBeArray:
    'categories must be an array of non-empty strings when provided',
  countryMustBeString: 'country must be a non-empty string when provided',
} as const;

export const SOURCES_LANGUAGE = {
  ENGLISH: 'en',
} as const;

export const SOURCES_DEFAULTS = {
  COUNTRY: 'us',
} as const;

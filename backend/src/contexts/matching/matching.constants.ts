import {
  ARTICLE_VECTOR_GEOGRAPHIES,
  ARTICLE_VECTOR_OUTLET_TYPES,
  type ArticleVectorGeography,
  type ArticleVectorOutletType,
} from '../../shared/infrastructure/vector-store/contracts/article-vector-metadata.contract';

export const MATCHING_EXECUTION_SERVICE = Symbol('MATCHING_EXECUTION_SERVICE');
export const MATCHING_REQUEST_VALIDATOR = Symbol('MATCHING_REQUEST_VALIDATOR');

export const MATCHING_HTTP_ROUTES = {
  ROOT: 'matching',
} as const;

export const MATCHING_OUTLET_TYPES = ARTICLE_VECTOR_OUTLET_TYPES;
export type MatchingOutletType = ArticleVectorOutletType;

export const MATCHING_GEOGRAPHIES = ARTICLE_VECTOR_GEOGRAPHIES;
export type MatchingGeography = ArticleVectorGeography;

export const MATCHING_LIMITS = {
  QUERY_TOP_K: 100,
  MAX_ARTICLES_PER_REPORTER: 3,
  MAX_WHY_MATCHED_REASONS: 3,
} as const;

export const MATCHING_SCORE_WEIGHTS = {
  SEMANTIC_SIMILARITY: 0.45,
  RECENCY: 0.2,
  OUTLET_FIT: 0.15,
  ANGLE_COVERAGE: 0.1,
  CONSISTENCY: 0.1,
} as const;

export const MATCHING_ARTICLE_RELEVANCE_WEIGHTS = [0.6, 0.3, 0.1] as const;

export const MATCHING_RECENCY_SCORES = {
  WITHIN_30_DAYS: 1,
  WITHIN_90_DAYS: 0.8,
  WITHIN_180_DAYS: 0.5,
  OLDER: 0.2,
} as const;

export const MATCHING_VALIDATION_MESSAGES = {
  briefRequired: 'brief must not be empty',
  outletTypesRequired: 'outletTypes must contain at least one outlet type',
  geographiesRequired: 'geographies must contain at least one geography',
  invalidOutletType: (value: string): string =>
    `outletTypes contains an invalid value: ${value}`,
  invalidGeography: (value: string): string =>
    `geographies contains an invalid value: ${value}`,
} as const;

export const MATCHING_ERROR_MESSAGES = {
  INVALID_DISTANCE_METRIC:
    'Matching requires cosine distance results from the vector store',
} as const;

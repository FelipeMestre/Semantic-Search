export const MATCHING_EXECUTION_SERVICE = Symbol('MATCHING_EXECUTION_SERVICE');
export const MATCHING_REQUEST_VALIDATOR = Symbol('MATCHING_REQUEST_VALIDATOR');

export const MATCHING_HTTP_ROUTES = {
  ROOT: 'matching',
} as const;

export type MatchingOutletType = string;

export const MATCHING_GEOGRAPHIES = {
  US: 'us',
  US_UK: 'us/uk',
  GLOBAL: 'global',
} as const;
export type MatchingGeography =
  (typeof MATCHING_GEOGRAPHIES)[keyof typeof MATCHING_GEOGRAPHIES];

export const MATCHING_GEOGRAPHY_ALIASES = {
  us: MATCHING_GEOGRAPHIES.US,
  'us-only': MATCHING_GEOGRAPHIES.US,
  us_only: MATCHING_GEOGRAPHIES.US,
  'us/uk': MATCHING_GEOGRAPHIES.US_UK,
  'us-uk': MATCHING_GEOGRAPHIES.US_UK,
  us_eu_uk: MATCHING_GEOGRAPHIES.US_UK,
  'us-eu-uk': MATCHING_GEOGRAPHIES.US_UK,
  global: MATCHING_GEOGRAPHIES.GLOBAL,
} as const;

export const MATCHING_GEOGRAPHY_COUNTRY_CODES = {
  [MATCHING_GEOGRAPHIES.US]: ['US'],
  [MATCHING_GEOGRAPHIES.US_UK]: ['US', 'GB', 'UK'],
} as const satisfies Record<
  Exclude<MatchingGeography, typeof MATCHING_GEOGRAPHIES.GLOBAL>,
  readonly string[]
>;

export const MATCHING_LIMITS = {
  QUERY_TOP_K: 100,
  MAX_REPORTERS: 15,
  MAX_ARTICLES_PER_REPORTER: 3,
  MAX_WHY_MATCHED_REASONS: 3,
} as const;

export const MATCHING_SCORE_WEIGHTS = {
  SEMANTIC_SIMILARITY: 0.5625,
  RECENCY: 0.25,
  OUTLET_FIT: 0.1875,
} as const;

export const MATCHING_ARTICLE_RELEVANCE_WEIGHTS = [0.6, 0.3, 0.1] as const;

export const MATCHING_RECENCY_SCORES = {
  WITHIN_5_DAYS: 1,
  WITHIN_10_DAYS: 0.8,
  WITHIN_30_DAYS: 0.5,
  OLDER: 0.2,
} as const;

export const MATCHING_VALIDATION_MESSAGES = {
  briefRequired: 'brief must not be empty',
  outletTypesRequired: 'outletTypes must contain at least one outlet type',
  geographiesRequired: 'geographies must contain at least one geography',
  invalidOutletType: 'outletTypes must contain non-empty strings',
  invalidGeography: (value: string): string =>
    `geographies contains an invalid value: ${value}`,
  invalidRefinements: 'refinements must be an array of strings',
  invalidRefinementEntry: 'each refinement must be a non-empty string',
} as const;

export const MATCHING_ERROR_MESSAGES = {
  INVALID_DISTANCE_METRIC:
    'Matching requires cosine distance results from the vector store',
} as const;

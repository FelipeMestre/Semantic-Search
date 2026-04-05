import type { VectorStoreMetadataValue } from './put-vectors.contract';

export const ARTICLE_VECTOR_OUTLET_TYPES = {
  NATIONAL_BUSINESS_TECH: 'national-business-tech',
  TRADE_SPECIALIST: 'trade-specialist',
  REGIONAL: 'regional',
  NEWSLETTERS: 'newsletters',
  PODCASTS: 'podcasts',
} as const;

export type ArticleVectorOutletType =
  (typeof ARTICLE_VECTOR_OUTLET_TYPES)[keyof typeof ARTICLE_VECTOR_OUTLET_TYPES];

export const ARTICLE_VECTOR_GEOGRAPHIES = {
  US_ONLY: 'us-only',
  US_EU_UK: 'us-eu-uk',
  GLOBAL: 'global',
} as const;

export type ArticleVectorGeography =
  (typeof ARTICLE_VECTOR_GEOGRAPHIES)[keyof typeof ARTICLE_VECTOR_GEOGRAPHIES];

export const ARTICLE_VECTOR_METADATA_FIELDS = {
  URL: 'url',
  REPORTER_NAME: 'reporterName',
  REPORTER_NORMALIZED_NAME: 'reporterNormalizedName',
  OUTLET_NAME: 'outletName',
  OUTLET_NORMALIZED_NAME: 'outletNormalizedName',
  OUTLET_TYPE: 'outletType',
  GEOGRAPHIES: 'geographies',
  TITLE: 'title',
  PUBLISHED_AT: 'publishedAt',
  DESCRIPTION: 'description',
  TOPICS: 'topics',
} as const;

export type ArticleVectorMetadata = Record<string, VectorStoreMetadataValue> & {
  url: string;
  reporterName: string;
  reporterNormalizedName: string;
  outletName: string;
  outletNormalizedName: string;
  outletType: ArticleVectorOutletType;
  geographies: ArticleVectorGeography[];
  title: string;
  publishedAt: string;
  description?: string;
  topics: string[];
};

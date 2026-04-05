import type { VectorStoreMetadataValue } from './put-vectors.contract';

export const ARTICLE_VECTOR_METADATA_FIELDS = {
  URL: 'url',
  REPORTER_NAME: 'reporterName',
  REPORTER_NORMALIZED_NAME: 'reporterNormalizedName',
  OUTLET_NAME: 'outletName',
  OUTLET_NORMALIZED_NAME: 'outletNormalizedName',
  OUTLET_TYPES: 'outletTypes',
  COUNTRY_CODE: 'countryCode',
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
  outletTypes: string[];
  countryCode?: string;
  title: string;
  publishedAt: string;
  description?: string;
  topics: string[];
};

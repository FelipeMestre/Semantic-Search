import type { SourceProviderName } from '../../sources.constants';

export interface FetchSourcesParams {
  category?: string;
  country?: string;
}

export interface FetchedSource {
  providerSourceId: string;
  name: string;
  description: string | null;
  url: string;
  category: string;
  language: string;
  countryCode: string;
}

export interface FetchSourcesResult {
  provider: SourceProviderName;
  totalResults: number;
  sources: FetchedSource[];
}

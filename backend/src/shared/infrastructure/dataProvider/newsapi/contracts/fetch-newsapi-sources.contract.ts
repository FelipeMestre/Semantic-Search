import { NEWSAPI_PROVIDER_NAME } from '../newsapi.constants';

export interface FetchNewsApiSourcesParams {
  category?: string;
  country?: string;
}

export interface NewsApiFetchedSource {
  providerSourceId: string;
  name: string;
  description: string | null;
  url: string;
  category: string;
  language: string;
  countryCode: string;
}

export interface FetchNewsApiSourcesResult {
  provider: typeof NEWSAPI_PROVIDER_NAME;
  totalResults: number;
  sources: NewsApiFetchedSource[];
}

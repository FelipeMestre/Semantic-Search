import type {
  FetchSourcesParams,
  FetchSourcesResult,
} from '../../domain/contracts/fetch-sources.contract';

export interface FetchSourcesCoordinatorResult {
  providerResults: FetchSourcesResult[];
}

export interface FetchSourcesCoordinatorContract {
  fetchSources(params: {
    providers?: string[];
    filters: FetchSourcesParams;
  }): Promise<FetchSourcesCoordinatorResult>;
}

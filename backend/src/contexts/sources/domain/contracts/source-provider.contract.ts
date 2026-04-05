import type { SourceProviderName } from '../../sources.constants';
import type {
  FetchSourcesParams,
  FetchSourcesResult,
} from './fetch-sources.contract';

export interface SourceProvider {
  readonly name: SourceProviderName;
  fetchSources(params: FetchSourcesParams): Promise<FetchSourcesResult>;
}

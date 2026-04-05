import type { IngestSourcesProviderResultDto } from './ingest-sources-provider-result.dto';

export interface IngestSourcesResultDto {
  providerResults: IngestSourcesProviderResultDto[];
  fetched: number;
  persistedSources: number;
  createdOutlets: number;
  updatedOutlets: number;
  createdCountries: number;
  createdOutletTypes: number;
  skippedNonEnglish: number;
}

import type { IngestSourcesResultDto } from './ingest-sources-result.dto';
import { IngestSourcesProviderResultDto } from './ingest-sources-provider-result.dto';

export class IngestSourcesResponseDto {
  constructor(
    public readonly providerResults: IngestSourcesProviderResultDto[],
    public readonly fetched: number,
    public readonly persistedSources: number,
    public readonly createdOutlets: number,
    public readonly updatedOutlets: number,
    public readonly createdCountries: number,
    public readonly createdOutletTypes: number,
    public readonly skippedNonEnglish: number,
  ) {}

  static fromApplication(
    result: IngestSourcesResultDto,
  ): IngestSourcesResponseDto {
    return new IngestSourcesResponseDto(
      result.providerResults,
      result.fetched,
      result.persistedSources,
      result.createdOutlets,
      result.updatedOutlets,
      result.createdCountries,
      result.createdOutletTypes,
      result.skippedNonEnglish,
    );
  }
}

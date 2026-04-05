export class IngestSourcesProviderResultDto {
  constructor(
    public readonly provider: string,
    public readonly fetched: number,
    public readonly persistedSources: number,
    public readonly createdOutlets: number,
    public readonly updatedOutlets: number,
    public readonly createdCountries: number,
    public readonly createdOutletTypes: number,
    public readonly skippedNonEnglish: number,
  ) {}
}

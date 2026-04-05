import type { IngestArticlesProviderResultDto } from './ingest-articles-provider-result.dto';

export class ProviderFetchResultResponseDto {
  constructor(
    public readonly provider: IngestArticlesProviderResultDto['provider'],
    public readonly query: string,
    public readonly totalResults: number,
  ) {}

  static fromApplication(
    providerResult: IngestArticlesProviderResultDto,
  ): ProviderFetchResultResponseDto {
    return new ProviderFetchResultResponseDto(
      providerResult.provider,
      providerResult.query,
      providerResult.totalResults,
    );
  }
}

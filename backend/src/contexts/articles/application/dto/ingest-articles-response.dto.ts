import type { IngestArticlesResultDto } from './ingest-articles-result.dto';
import { ArticleResponseDto } from './article-response.dto';
import { ProviderFetchResultResponseDto } from './provider-fetch-result-response.dto';

interface IngestArticlesResponseDtoParams {
  from?: string;
  to?: string;
  pageSize?: number;
  pageNumber?: number;
  topics: string[];
  result: IngestArticlesResultDto;
}

export class IngestArticlesResponseDto {
  constructor(
    public readonly from: string | undefined,
    public readonly to: string | undefined,
    public readonly pageSize: number | undefined,
    public readonly pageNumber: number | undefined,
    public readonly topics: string[],
    public readonly totalResults: number,
    public readonly providerResults: ProviderFetchResultResponseDto[],
    public readonly articles: ArticleResponseDto[],
  ) {}

  static fromDomain({
    from,
    to,
    pageSize,
    pageNumber,
    topics,
    result,
  }: IngestArticlesResponseDtoParams): IngestArticlesResponseDto {
    return new IngestArticlesResponseDto(
      from,
      to,
      pageSize,
      pageNumber,
      topics,
      result.totalResults,
      result.providerResults.map((providerResult) =>
        ProviderFetchResultResponseDto.fromApplication(providerResult),
      ),
      result.articles.map((article) => ArticleResponseDto.fromDomain(article)),
    );
  }
}

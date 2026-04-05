import { MatchingQuerySummaryDto } from './matching-query-summary.dto';
import { MatchingResultDto } from './matching-result.dto';
import { ReporterMatchResponseDto } from './reporter-match-response.dto';

export class MatchingResponseDto {
  constructor(
    public readonly querySummary: MatchingQuerySummaryDto,
    public readonly reporters: ReporterMatchResponseDto[],
    public readonly totalReporters: number,
    public readonly totalCandidateArticles: number,
  ) {}

  static fromApplication(result: MatchingResultDto): MatchingResponseDto {
    return new MatchingResponseDto(
      result.querySummary,
      result.reporters.map((reporter) =>
        ReporterMatchResponseDto.fromDomain(reporter),
      ),
      result.reporters.length,
      result.totalCandidateArticles,
    );
  }
}

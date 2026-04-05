import type { ReporterMatch } from '../../domain/entities/reporter-match.entity';
import { MatchingQuerySummaryDto } from './matching-query-summary.dto';

export class MatchingResultDto {
  constructor(
    public readonly querySummary: MatchingQuerySummaryDto,
    public readonly reporters: ReporterMatch[],
    public readonly totalCandidateArticles: number,
  ) {}
}

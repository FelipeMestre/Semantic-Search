import type { ReporterMatch } from '../../domain/entities/reporter-match.entity';
import { MatchedArticleResponseDto } from './matched-article-response.dto';
import { ReporterScoreBreakdownResponseDto } from './reporter-score-breakdown-response.dto';

function roundScore(value: number): number {
  return Number(value.toFixed(4));
}

export class ReporterMatchResponseDto {
  constructor(
    public readonly reporterKey: string,
    public readonly reporterName: string,
    public readonly outletName: string,
    public readonly outletTypes: string[],
    public readonly countryCode: string | null,
    public readonly reporterScore: number,
    public readonly scoreBreakdown: ReporterScoreBreakdownResponseDto,
    public readonly coveredTopics: string[],
    public readonly whyMatched: string[],
    public readonly articles: MatchedArticleResponseDto[],
  ) {}

  static fromDomain(reporter: ReporterMatch): ReporterMatchResponseDto {
    return new ReporterMatchResponseDto(
      reporter.reporterKey,
      reporter.reporterName,
      reporter.outletName,
      reporter.outletTypes,
      reporter.countryCode,
      roundScore(reporter.reporterScore),
      ReporterScoreBreakdownResponseDto.fromDomain(reporter.scoreBreakdown),
      reporter.coveredTopics,
      reporter.whyMatched,
      reporter.articles.map((article) =>
        MatchedArticleResponseDto.fromDomain(article),
      ),
    );
  }
}

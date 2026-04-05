import type { ReporterScoreBreakdown } from '../../domain/entities/reporter-match.entity';

function roundScore(value: number): number {
  return Number(value.toFixed(4));
}

export class ReporterScoreBreakdownResponseDto {
  constructor(
    public readonly semanticSimilarityScore: number,
    public readonly recencyScore: number,
    public readonly outletFitScore: number,
    public readonly angleCoverageScore: number,
    public readonly consistencyScore: number,
  ) {}

  static fromDomain(
    breakdown: ReporterScoreBreakdown,
  ): ReporterScoreBreakdownResponseDto {
    return new ReporterScoreBreakdownResponseDto(
      roundScore(breakdown.semanticSimilarityScore),
      roundScore(breakdown.recencyScore),
      roundScore(breakdown.outletFitScore),
      roundScore(breakdown.angleCoverageScore),
      roundScore(breakdown.consistencyScore),
    );
  }
}

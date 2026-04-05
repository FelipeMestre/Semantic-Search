import type { MatchingRequestDto } from './matching-request.dto';

export class MatchingQuerySummaryDto {
  constructor(
    public readonly brief: string,
    public readonly outletTypes: string[],
    public readonly geographies: string[],
    public readonly focusPublications?: string,
    public readonly competitors?: string,
    public readonly refinements?: string[],
  ) {}

  static fromRequest(request: MatchingRequestDto): MatchingQuerySummaryDto {
    return new MatchingQuerySummaryDto(
      request.brief.trim(),
      Array.from(new Set(request.outletTypes)),
      Array.from(new Set(request.geographies)),
      request.focusPublications?.trim() || undefined,
      request.competitors?.trim() || undefined,
      request.refinements && request.refinements.length > 0
        ? [...request.refinements]
        : undefined,
    );
  }
}

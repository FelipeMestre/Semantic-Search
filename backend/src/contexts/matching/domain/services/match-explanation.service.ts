import { Injectable } from '@nestjs/common';
import {
  MATCHING_LIMITS,
  type MatchingOutletType,
} from '../../matching.constants';
import type { ReporterMatch } from '../entities/reporter-match.entity';

@Injectable()
export class MatchExplanationService {
  buildWhyMatched(
    reporterMatch: ReporterMatch,
    requestedOutletTypes: MatchingOutletType[],
  ): string[] {
    const reasons: string[] = [];
    const topArticle = reporterMatch.articles[0];

    if (topArticle) {
      reasons.push(
        `Top supporting article "${topArticle.title}" was published on ${this.formatDate(
          topArticle.publishedAt,
        )}.`,
      );

      if (topArticle.recencyScore >= 0.8) {
        reasons.push(
          'Recent coverage strengthens the relevance of this match.',
        );
      }
    }

    if (requestedOutletTypes.length > 0) {
      reasons.push(
        reporterMatch.outletTypes.includes(requestedOutletTypes[0])
          ? 'Matches the preferred outlet type for this search.'
          : 'Matches an allowed secondary outlet type for this search.',
      );
    }

    return Array.from(new Set(reasons)).slice(
      0,
      MATCHING_LIMITS.MAX_WHY_MATCHED_REASONS,
    );
  }

  private formatDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toISOString().slice(0, 10);
  }
}

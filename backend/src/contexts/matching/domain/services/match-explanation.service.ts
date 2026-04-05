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
    briefTopics: string[],
    requestedOutletTypes: MatchingOutletType[],
  ): string[] {
    const reasons: string[] = [];
    const topArticle = reporterMatch.articles[0];
    const overlappingTopics = reporterMatch.coveredTopics.filter((topic) =>
      briefTopics.includes(topic),
    );

    if (overlappingTopics.length > 0) {
      reasons.push(
        `Covers ${overlappingTopics.slice(0, 3).join(', ')} in the reporter's most relevant recent articles.`,
      );
    }

    if (topArticle) {
      reasons.push(
        `Top supporting article "${topArticle.title}" was published on ${this.formatDate(
          topArticle.publishedAt,
        )}.`,
      );
    }

    if (requestedOutletTypes.length > 0) {
      reasons.push(
        reporterMatch.outletTypes.includes(requestedOutletTypes[0])
          ? 'Matches the preferred outlet type for this search.'
          : 'Matches an allowed secondary outlet type for this search.',
      );
    }

    if (
      reasons.length < MATCHING_LIMITS.MAX_WHY_MATCHED_REASONS &&
      reporterMatch.scoreBreakdown.consistencyScore >= 0.6
    ) {
      reasons.push(
        'Shows consistent topic coverage across the reporter’s strongest supporting articles.',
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

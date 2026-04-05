import { BadGatewayException, Inject, Injectable } from '@nestjs/common';
import type { ArticleVectorMetadata } from '../../../../shared/infrastructure/vector-store/contracts/article-vector-metadata.contract';
import { ARTICLE_VECTOR_METADATA_FIELDS } from '../../../../shared/infrastructure/vector-store/contracts/article-vector-metadata.contract';
import { EMBEDDINGS_PROVIDER } from '../../../../shared/infrastructure/embeddings/embeddings.constants';
import type { EmbeddingsProviderContract } from '../../../../shared/infrastructure/embeddings/contracts/embeddings-provider.contract';
import type { QueriedVectorItem } from '../../../../shared/infrastructure/vector-store/contracts/query-vectors.contract';
import type { VectorStoreProviderContract } from '../../../../shared/infrastructure/vector-store/contracts/vector-store-provider.contract';
import { VECTOR_STORE_PROVIDER } from '../../../../shared/infrastructure/vector-store/vector-store.constants';
import {
  MATCHING_ERROR_MESSAGES,
  MATCHING_GEOGRAPHY_ALIASES,
  MATCHING_GEOGRAPHY_COUNTRY_CODES,
  MATCHING_GEOGRAPHIES,
  MATCHING_LIMITS,
  type MatchingGeography,
  type MatchingOutletType,
} from '../../matching.constants';
import type { MatchingExecutionServiceContract } from '../contracts/matching-execution-service.contract';
import { MatchingQuerySummaryDto } from '../dto/matching-query-summary.dto';
import { MatchingRequestDto } from '../dto/matching-request.dto';
import { MatchingResultDto } from '../dto/matching-result.dto';
import {
  MatchingRankingService,
  type ReporterArticleCandidate,
} from '../../domain/services/matching-ranking.service';
import { MatchExplanationService } from '../../domain/services/match-explanation.service';
import { BriefTopicExtractionService } from '../../domain/services/brief-topic-extraction.service';
import { normalizeCountryCode } from '../../../../shared/utils/country.util';
import { splitCommaSeparatedList } from '../../../../shared/utils/text-normalization.util';

interface ReporterGroup {
  reporterKey: string;
  reporterName: string;
  outletName: string;
  outletTypes: string[];
  countryCode?: string;
  articles: ReporterArticleCandidate[];
}

@Injectable()
export class MatchingExecutionService implements MatchingExecutionServiceContract {
  constructor(
    @Inject(EMBEDDINGS_PROVIDER)
    private readonly embeddingsProvider: EmbeddingsProviderContract,
    @Inject(VECTOR_STORE_PROVIDER)
    private readonly vectorStoreProvider: VectorStoreProviderContract,
    private readonly matchingRankingService: MatchingRankingService,
    private readonly matchExplanationService: MatchExplanationService,
    private readonly briefTopicExtractionService: BriefTopicExtractionService,
  ) {}

  async execute(request: MatchingRequestDto): Promise<MatchingResultDto> {
    const normalizedRequest = this.normalizeRequest(request);
    const embedding = await this.embeddingsProvider.embedText(
      this.buildQueryText(normalizedRequest),
    );
    const vectorQueryResult = await this.vectorStoreProvider.queryByVector({
      vector: embedding.vector,
      topK: MATCHING_LIMITS.QUERY_TOP_K,
      returnDistance: true,
      returnMetadata: true,
    });

    if (vectorQueryResult.distanceMetric !== 'cosine') {
      throw new BadGatewayException(
        MATCHING_ERROR_MESSAGES.INVALID_DISTANCE_METRIC,
      );
    }

    const filteredCandidates = vectorQueryResult.vectors
      .map((vector) => this.mapVectorToCandidate(vector))
      .filter(
        (candidate): candidate is ReporterArticleCandidate =>
          candidate !== null,
      )
      .filter((candidate) =>
        this.matchesFilters(
          candidate,
          normalizedRequest.outletTypes,
          normalizedRequest.geographies,
          normalizedRequest.focusPublications,
        ),
      );

    const reporterGroups = this.groupByReporter(filteredCandidates);
    const briefTopics = this.briefTopicExtractionService.extractTopics(
      normalizedRequest.brief,
    );
    const reporters = Array.from(reporterGroups.values())
      .map((group) => {
        const rankedReporter = this.matchingRankingService.rankReporter({
          brief: normalizedRequest.brief,
          requestedOutletTypes: normalizedRequest.outletTypes,
          reporterKey: group.reporterKey,
          reporterName: group.reporterName,
          outletName: group.outletName,
          outletTypes: group.outletTypes,
          countryCode: group.countryCode,
          articles: group.articles,
        });

        return rankedReporter.withWhyMatched(
          this.matchExplanationService.buildWhyMatched(
            rankedReporter,
            briefTopics,
            normalizedRequest.outletTypes,
          ),
        );
      })
      .sort((left, right) => {
        return (
          right.reporterScore - left.reporterScore ||
          (right.articles[0]?.similarityScore ?? 0) -
            (left.articles[0]?.similarityScore ?? 0) ||
          Date.parse(right.articles[0]?.publishedAt ?? '') -
            Date.parse(left.articles[0]?.publishedAt ?? '')
        );
      });

    return new MatchingResultDto(
      MatchingQuerySummaryDto.fromRequest(normalizedRequest),
      reporters,
      reporters.reduce(
        (total, reporter) => total + reporter.articles.length,
        0,
      ),
    );
  }

  private normalizeRequest(request: MatchingRequestDto): MatchingRequestDto {
    return {
      brief: request.brief.trim(),
      outletTypes: Array.from(
        new Set(
          request.outletTypes
            .map((outletType) => outletType.trim())
            .filter((outletType) => outletType.length > 0),
        ),
      ),
      geographies: Array.from(
        new Set(
          request.geographies
            .map((geography) => this.normalizeMatchingGeography(geography))
            .filter((geography): geography is MatchingGeography =>
              Boolean(geography),
            ),
        ),
      ),
      focusPublications: request.focusPublications?.trim() || undefined,
      competitors: request.competitors?.trim() || undefined,
    };
  }

  private buildQueryText(request: MatchingRequestDto): string {
    return [
      request.brief,
      request.competitors
        ? `Competitors or related announcements: ${request.competitors}`
        : undefined,
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  private mapVectorToCandidate(
    vector: QueriedVectorItem,
  ): ReporterArticleCandidate | null {
    if (
      typeof vector.distance !== 'number' ||
      !Number.isFinite(vector.distance) ||
      !vector.metadata
    ) {
      return null;
    }

    const metadata = this.parseMetadata(vector.metadata);

    if (!metadata) {
      return null;
    }

    return {
      articleKey: vector.key,
      url: metadata.url,
      title: metadata.title,
      outletName: metadata.outletName,
      outletNormalizedName: metadata.outletNormalizedName,
      outletTypes: metadata.outletTypes,
      countryCode: metadata.countryCode,
      reporterName: metadata.reporterName,
      reporterNormalizedName: metadata.reporterNormalizedName,
      description: metadata.description,
      publishedAt: metadata.publishedAt,
      topics: metadata.topics,
      distance: vector.distance,
    };
  }

  private parseMetadata(
    metadata: Record<string, unknown>,
  ): ArticleVectorMetadata | null {
    const url = this.readNonEmptyString(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.URL],
    );
    const reporterName = this.readNonEmptyString(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.REPORTER_NAME],
    );
    const reporterNormalizedName = this.readNonEmptyString(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.REPORTER_NORMALIZED_NAME],
    );
    const outletName = this.readNonEmptyString(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.OUTLET_NAME],
    );
    const outletNormalizedName = this.readNonEmptyString(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.OUTLET_NORMALIZED_NAME],
    );
    const outletTypes = this.readOutletTypes(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.OUTLET_TYPES],
    );
    const countryCode = this.readOptionalCountryCode(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.COUNTRY_CODE],
    );
    const title = this.readNonEmptyString(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.TITLE],
    );
    const publishedAt = this.readIsoDateString(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.PUBLISHED_AT],
    );
    const topics = this.readTopics(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.TOPICS],
    );

    if (
      !url ||
      !reporterName ||
      !reporterNormalizedName ||
      !outletName ||
      !outletNormalizedName ||
      !outletTypes ||
      !title ||
      !publishedAt ||
      !topics
    ) {
      return null;
    }

    const description = this.readOptionalString(
      metadata[ARTICLE_VECTOR_METADATA_FIELDS.DESCRIPTION],
    );

    return {
      url,
      reporterName,
      reporterNormalizedName,
      outletName,
      outletNormalizedName,
      outletTypes,
      ...(countryCode ? { countryCode } : {}),
      title,
      publishedAt,
      ...(description ? { description } : {}),
      topics,
    };
  }

  private readNonEmptyString(value: unknown): string | null {
    return typeof value === 'string' && value.trim().length > 0
      ? value.trim()
      : null;
  }

  private readOptionalString(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim().length > 0
      ? value.trim()
      : undefined;
  }

  private readIsoDateString(value: unknown): string | null {
    const dateString = this.readNonEmptyString(value);

    if (!dateString || Number.isNaN(Date.parse(dateString))) {
      return null;
    }

    return dateString;
  }

  private readOutletTypes(value: unknown): string[] | null {
    if (!Array.isArray(value)) {
      return null;
    }

    const outletTypes = value.filter(
      (outletType): outletType is string =>
        typeof outletType === 'string' && outletType.trim().length > 0,
    );

    return outletTypes.length > 0 ? Array.from(new Set(outletTypes)) : null;
  }

  private readOptionalCountryCode(value: unknown): string | undefined {
    return typeof value === 'string'
      ? (normalizeCountryCode(value) ?? undefined)
      : undefined;
  }

  private readTopics(value: unknown): string[] | null {
    if (!Array.isArray(value)) {
      return null;
    }

    const topics = value.filter(
      (topic): topic is string =>
        typeof topic === 'string' && topic.trim().length > 0,
    );

    return topics.length > 0 ? Array.from(new Set(topics)) : null;
  }

  private matchesFilters(
    candidate: ReporterArticleCandidate,
    outletTypes: MatchingOutletType[],
    geographies: MatchingGeography[],
    focusPublications?: string,
  ): boolean {
    if (
      !candidate.outletTypes.some((candidateOutletType) =>
        outletTypes.includes(candidateOutletType),
      )
    ) {
      return false;
    }

    if (!this.matchesRequestedGeographies(candidate.countryCode, geographies)) {
      return false;
    }

    const publicationAllowlist = splitCommaSeparatedList(focusPublications);

    if (
      publicationAllowlist.length > 0 &&
      !publicationAllowlist.includes(candidate.outletNormalizedName)
    ) {
      return false;
    }

    return true;
  }

  private groupByReporter(
    candidates: ReporterArticleCandidate[],
  ): Map<string, ReporterGroup> {
    return candidates.reduce((groups, candidate) => {
      const reporterKey = `${candidate.reporterNormalizedName}::${candidate.outletNormalizedName}`;
      const existingGroup = groups.get(reporterKey);

      if (existingGroup) {
        existingGroup.articles.push(candidate);
        existingGroup.outletTypes = Array.from(
          new Set([...existingGroup.outletTypes, ...candidate.outletTypes]),
        );
        existingGroup.countryCode ??= candidate.countryCode;
        return groups;
      }

      groups.set(reporterKey, {
        reporterKey,
        reporterName: candidate.reporterName,
        outletName: candidate.outletName,
        outletTypes: candidate.outletTypes,
        countryCode: candidate.countryCode,
        articles: [candidate],
      });

      return groups;
    }, new Map<string, ReporterGroup>());
  }

  private normalizeMatchingGeography(
    geography: string,
  ): MatchingGeography | null {
    return (
      MATCHING_GEOGRAPHY_ALIASES[
        geography
          .trim()
          .toLowerCase() as keyof typeof MATCHING_GEOGRAPHY_ALIASES
      ] ?? null
    );
  }

  private matchesRequestedGeographies(
    countryCode: string | undefined,
    requestedGeographies: MatchingGeography[],
  ): boolean {
    if (requestedGeographies.includes(MATCHING_GEOGRAPHIES.GLOBAL)) {
      return true;
    }

    if (!countryCode) {
      return false;
    }

    return requestedGeographies.some((requestedGeography) => {
      if (requestedGeography === MATCHING_GEOGRAPHIES.GLOBAL) {
        return true;
      }

      const allowedCountryCodes = MATCHING_GEOGRAPHY_COUNTRY_CODES[
        requestedGeography
      ] as readonly string[] | undefined;

      return allowedCountryCodes?.includes(countryCode) ?? false;
    });
  }
}

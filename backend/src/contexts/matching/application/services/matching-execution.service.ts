import { Inject, Injectable } from '@nestjs/common';
import { PERSISTED_CONVERSATION_REPOSITORY } from '../../../../shared/infrastructure/database/database.constants';
import type { PersistedConversationRepositoryContract } from '../../../../shared/infrastructure/database/contracts/persisted-conversation-repository.contract';
import type { InfrastructureLoggerContract } from '../../../../shared/infrastructure/logging/contracts/infrastructure-logger.contract';
import {
  INFRASTRUCTURE_LOGGER,
  LOGGING_MODULE_NAMES,
  LOGGING_OPERATIONS,
  LOGGING_STATUSES,
} from '../../../../shared/infrastructure/logging/logging.constants';
import type { ArticleVectorMetadata } from '../../../../shared/infrastructure/vector-store/contracts/article-vector-metadata.contract';
import { ARTICLE_VECTOR_METADATA_FIELDS } from '../../../../shared/infrastructure/vector-store/contracts/article-vector-metadata.contract';
import { EMBEDDINGS_PROVIDER } from '../../../../shared/infrastructure/embeddings/embeddings.constants';
import type { EmbeddingsProviderContract } from '../../../../shared/infrastructure/embeddings/contracts/embeddings-provider.contract';
import type { QueriedVectorItem } from '../../../../shared/infrastructure/vector-store/contracts/query-vectors.contract';
import type { VectorStoreProviderContract } from '../../../../shared/infrastructure/vector-store/contracts/vector-store-provider.contract';
import { VECTOR_STORE_PROVIDER } from '../../../../shared/infrastructure/vector-store/vector-store.constants';
import {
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
import { normalizeCountryCode } from '../../../../shared/utils/country.util';
import { splitCommaSeparatedList } from '../../../../shared/utils/text-normalization.util';

interface ReporterGroup {
  reporterKey: string;
  reporterName: string;
  articles: ReporterArticleCandidate[];
}

interface CandidateFilterEvaluation {
  candidate: ReporterArticleCandidate;
  matches: boolean;
  reasons: string[];
}

@Injectable()
export class MatchingExecutionService implements MatchingExecutionServiceContract {
  constructor(
    @Inject(EMBEDDINGS_PROVIDER)
    private readonly embeddingsProvider: EmbeddingsProviderContract,
    @Inject(VECTOR_STORE_PROVIDER)
    private readonly vectorStoreProvider: VectorStoreProviderContract,
    @Inject(PERSISTED_CONVERSATION_REPOSITORY)
    private readonly conversationRepository: PersistedConversationRepositoryContract,
    @Inject(INFRASTRUCTURE_LOGGER)
    private readonly infrastructureLogger: InfrastructureLoggerContract,
    private readonly matchingRankingService: MatchingRankingService,
    private readonly matchExplanationService: MatchExplanationService,
  ) {}

  async execute(request: MatchingRequestDto): Promise<MatchingResultDto> {
    const normalizedRequest = this.normalizeRequest(request);
    const queryText = this.buildQueryText(normalizedRequest);

    this.infrastructureLogger.info({
      module: LOGGING_MODULE_NAMES.MATCHING,
      operation: LOGGING_OPERATIONS.EXECUTE_MATCHING,
      entity: 'matching-request',
      status: LOGGING_STATUSES.STARTED,
      metadata: {
        request,
        normalizedRequest,
        queryText,
      },
      message: 'Starting semantic matching execution.',
    });

    const embedding = await this.embeddingsProvider.embedText(queryText);
    const vectorQueryResult = await this.vectorStoreProvider.queryByVector({
      vector: embedding.vector,
      topK: MATCHING_LIMITS.QUERY_TOP_K,
      returnDistance: true,
      returnMetadata: true,
    });

    const vectorDiagnostics = vectorQueryResult.vectors.map((vector) =>
      this.inspectVectorResult(vector),
    );
    const mappedCandidates = vectorQueryResult.vectors
      .map((vector) => this.mapVectorToCandidate(vector))
      .filter(
        (candidate): candidate is ReporterArticleCandidate =>
          candidate !== null,
      );
    const filterEvaluations = mappedCandidates.map((candidate) =>
      this.evaluateFilters(
        candidate,
        normalizedRequest.outletTypes,
        normalizedRequest.geographies,
        normalizedRequest.focusPublications,
      ),
    );
    const filteredCandidates = filterEvaluations
      .filter((evaluation) => evaluation.matches)
      .map((evaluation) => evaluation.candidate);

    this.infrastructureLogger.info({
      module: LOGGING_MODULE_NAMES.MATCHING,
      operation: LOGGING_OPERATIONS.FILTER_MATCHING_CANDIDATES,
      entity: 'matching-candidates',
      status: LOGGING_STATUSES.SUCCEEDED,
      metadata: {
        vectorQuery: {
          distanceMetric: vectorQueryResult.distanceMetric,
          returnedVectors: vectorQueryResult.vectors.length,
          rawVectors: vectorDiagnostics,
        },
        mappedCandidateCount: mappedCandidates.length,
        discardedBeforeFiltering: vectorDiagnostics.filter(
          (diagnostic) => !diagnostic.parseable,
        ),
        filterSummary: {
          passed: filteredCandidates.length,
          rejected: filterEvaluations.filter(
            (evaluation) => !evaluation.matches,
          ).length,
          rejectionsByReason: this.summarizeRejections(filterEvaluations),
        },
        filterEvaluations,
      },
      message:
        'Evaluated semantic-search candidates and applied deterministic matching filters.',
    });

    const reporterGroups = this.groupByReporter(filteredCandidates);
    const reporters = Array.from(reporterGroups.values())
      .map((group) => {
        const rankedReporter = this.matchingRankingService.rankReporter({
          requestedOutletTypes: normalizedRequest.outletTypes,
          reporterKey: group.reporterKey,
          reporterName: group.reporterName,
          articles: group.articles,
        });

        return rankedReporter.withWhyMatched(
          this.matchExplanationService.buildWhyMatched(
            rankedReporter,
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
      })
      .slice(0, MATCHING_LIMITS.MAX_REPORTERS);

    const result = new MatchingResultDto(
      MatchingQuerySummaryDto.fromRequest(normalizedRequest),
      reporters,
      reporters.reduce(
        (total, reporter) => total + reporter.articles.length,
        0,
      ),
    );

    this.infrastructureLogger.info({
      module: LOGGING_MODULE_NAMES.MATCHING,
      operation: LOGGING_OPERATIONS.RETURN_MATCHING_RESULT,
      entity: 'matching-result',
      status: LOGGING_STATUSES.SUCCEEDED,
      metadata: {
        totalReporters: result.reporters.length,
        totalCandidateArticles: result.totalCandidateArticles,
        reporters: result.reporters,
      },
      message: 'Returning semantic matching result.',
    });

    if (request.conversationId) {
      await this.persistConversation(request, result);
    }

    return result;
  }

  private async persistConversation(
    request: MatchingRequestDto,
    result: MatchingResultDto,
  ): Promise<void> {
    try {
      const existing = await this.conversationRepository.findById(
        request.conversationId!,
      );

      if (!existing) {
        return;
      }

      await this.conversationRepository.save({
        ...existing,
        prompt: request.brief,
        status: 'submitted',
        filters: {
          outletTypes: request.outletTypes,
          geographies: request.geographies,
          ...(request.focusPublications
            ? { focusPublications: request.focusPublications }
            : {}),
          ...(request.competitors
            ? { competitors: request.competitors }
            : {}),
        },
        refinements: request.refinements ?? existing.refinements ?? [],
        resultSnapshot: {
          querySummary: result.querySummary,
          reporters: result.reporters,
          totalCandidateArticles: result.totalCandidateArticles,
        },
      });
    } catch (error) {
      this.infrastructureLogger.warn({
        module: LOGGING_MODULE_NAMES.MATCHING,
        operation: LOGGING_OPERATIONS.EXECUTE_MATCHING,
        entity: 'conversation',
        status: LOGGING_STATUSES.FAILED,
        metadata: {
          conversationId: request.conversationId,
          error: error instanceof Error ? error.message : String(error),
        },
        message:
          'Failed to persist conversation after matching. Search results were still returned successfully.',
      });
    }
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
      refinements: request.refinements
        ?.map((refinement) => refinement.trim())
        .filter((refinement) => refinement.length > 0),
    };
  }

  private buildQueryText(request: MatchingRequestDto): string {
    return [
      request.brief,
      request.competitors
        ? `Competitors or related announcements: ${request.competitors}`
        : undefined,
      ...(request.refinements ?? []).map(
        (refinement) => `Refinement: ${refinement}`,
      ),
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

  private evaluateFilters(
    candidate: ReporterArticleCandidate,
    outletTypes: MatchingOutletType[],
    geographies: MatchingGeography[],
    focusPublications?: string,
  ): CandidateFilterEvaluation {
    const reasons: string[] = [];

    if (
      !candidate.outletTypes.some((candidateOutletType) =>
        outletTypes.includes(candidateOutletType),
      )
    ) {
      reasons.push('outletTypeMismatch');
    }

    if (!this.matchesRequestedGeographies(candidate.countryCode, geographies)) {
      reasons.push('geographyMismatch');
    }

    const publicationAllowlist = splitCommaSeparatedList(focusPublications);

    if (
      publicationAllowlist.length > 0 &&
      !publicationAllowlist.includes(candidate.outletNormalizedName)
    ) {
      reasons.push('focusPublicationMismatch');
    }

    return {
      candidate,
      matches: reasons.length === 0,
      reasons,
    };
  }

  private groupByReporter(
    candidates: ReporterArticleCandidate[],
  ): Map<string, ReporterGroup> {
    return candidates.reduce((groups, candidate) => {
      const reporterKey = candidate.reporterNormalizedName;
      const existingGroup = groups.get(reporterKey);

      if (existingGroup) {
        existingGroup.articles.push(candidate);
        return groups;
      }

      groups.set(reporterKey, {
        reporterKey,
        reporterName: candidate.reporterName,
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

  private inspectVectorResult(vector: QueriedVectorItem): {
    key: string;
    distance?: number;
    metadata?: Record<string, unknown>;
    parseable: boolean;
    issues: string[];
  } {
    const issues: string[] = [];

    if (
      typeof vector.distance !== 'number' ||
      !Number.isFinite(vector.distance)
    ) {
      issues.push('invalidDistance');
    }

    if (!vector.metadata) {
      issues.push('missingMetadata');
    }

    if (vector.metadata) {
      const parsedMetadata = this.parseMetadata(vector.metadata);

      if (!parsedMetadata) {
        issues.push('unparseableMetadata');
      }
    }

    return {
      key: vector.key,
      distance: vector.distance,
      metadata: vector.metadata,
      parseable: issues.length === 0,
      issues,
    };
  }

  private summarizeRejections(
    evaluations: CandidateFilterEvaluation[],
  ): Record<string, number> {
    return evaluations
      .filter((evaluation) => !evaluation.matches)
      .flatMap((evaluation) => evaluation.reasons)
      .reduce<Record<string, number>>((summary, reason) => {
        summary[reason] = (summary[reason] ?? 0) + 1;
        return summary;
      }, {});
  }
}

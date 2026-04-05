import { Inject, Injectable } from '@nestjs/common';
import {
  FETCH_SOURCES_COORDINATOR,
  SOURCES_PERSISTENCE_SERVICE,
} from '../../sources.constants';
import type { FetchSourcesCoordinatorContract } from '../contracts/fetch-sources-coordinator.contract';
import type { SourcesIngestionServiceContract } from '../contracts/sources-ingestion-service.contract';
import type { SourcesPersistenceServiceContract } from '../contracts/sources-persistence-service.contract';
import { PersistSourcesSummaryDto } from '../dto/persist-sources-summary.dto';
import { IngestSourcesProviderResultDto } from '../dto/ingest-sources-provider-result.dto';
import type { IngestSourcesRequestDto } from '../dto/ingest-sources-request.dto';
import type { IngestSourcesResultDto } from '../dto/ingest-sources-result.dto';
import { Source } from '../../domain/entities/source.entity';

@Injectable()
export class SourcesIngestionOrchestrator implements SourcesIngestionServiceContract {
  constructor(
    @Inject(FETCH_SOURCES_COORDINATOR)
    private readonly fetchSourcesCoordinator: FetchSourcesCoordinatorContract,
    @Inject(SOURCES_PERSISTENCE_SERVICE)
    private readonly sourcesPersistenceService: SourcesPersistenceServiceContract,
  ) {}

  async ingestSources(
    request: IngestSourcesRequestDto,
  ): Promise<IngestSourcesResultDto> {
    const categories = this.resolveRequestedCategories(request);
    const providerSummaryByName = new Map<string, PersistSourcesSummaryDto>();

    for (const category of categories) {
      const fetchSourcesResult =
        await this.fetchSourcesCoordinator.fetchSources({
          providers: request.providers,
          filters: {
            category,
            country: request.country,
          },
        });

      for (const providerResult of fetchSourcesResult.providerResults) {
        const persistenceSummary =
          await this.sourcesPersistenceService.persistSources(
            providerResult.provider,
            providerResult.sources.map(
              (source) =>
                new Source(
                  providerResult.provider,
                  source.providerSourceId,
                  source.name,
                  source.description,
                  source.url,
                  source.category,
                  source.language,
                  source.countryCode,
                ),
            ),
          );

        const currentSummary = providerSummaryByName.get(providerResult.provider);

        providerSummaryByName.set(
          providerResult.provider,
          currentSummary === undefined
            ? persistenceSummary
            : this.mergePersistenceSummaries(currentSummary, persistenceSummary),
        );
      }
    }

    const providerResults = Array.from(providerSummaryByName.entries()).map(
      ([provider, summary]) => this.mapProviderResult(provider, summary),
    );

    return {
      providerResults,
      fetched: providerResults.reduce(
        (total, result) => total + result.fetched,
        0,
      ),
      persistedSources: providerResults.reduce(
        (total, result) => total + result.persistedSources,
        0,
      ),
      createdOutlets: providerResults.reduce(
        (total, result) => total + result.createdOutlets,
        0,
      ),
      updatedOutlets: providerResults.reduce(
        (total, result) => total + result.updatedOutlets,
        0,
      ),
      createdCountries: providerResults.reduce(
        (total, result) => total + result.createdCountries,
        0,
      ),
      createdOutletTypes: providerResults.reduce(
        (total, result) => total + result.createdOutletTypes,
        0,
      ),
      skippedNonEnglish: providerResults.reduce(
        (total, result) => total + result.skippedNonEnglish,
        0,
      ),
    };
  }

  private resolveRequestedCategories(request: IngestSourcesRequestDto): Array<
    string | undefined
  > {
    if (request.categories !== undefined && request.categories.length > 0) {
      return Array.from(new Set(request.categories));
    }

    if (request.category !== undefined) {
      return [request.category];
    }

    return [undefined];
  }

  private mergePersistenceSummaries(
    left: PersistSourcesSummaryDto,
    right: PersistSourcesSummaryDto,
  ): PersistSourcesSummaryDto {
    return new PersistSourcesSummaryDto(
      left.fetched + right.fetched,
      left.persistedSources + right.persistedSources,
      left.createdOutlets + right.createdOutlets,
      left.updatedOutlets + right.updatedOutlets,
      left.createdCountries + right.createdCountries,
      left.createdOutletTypes + right.createdOutletTypes,
      left.skippedNonEnglish + right.skippedNonEnglish,
    );
  }

  private mapProviderResult(
    provider: string,
    summary: PersistSourcesSummaryDto,
  ): IngestSourcesProviderResultDto {
    return new IngestSourcesProviderResultDto(
      provider,
      summary.fetched,
      summary.persistedSources,
      summary.createdOutlets,
      summary.updatedOutlets,
      summary.createdCountries,
      summary.createdOutletTypes,
      summary.skippedNonEnglish,
    );
  }
}

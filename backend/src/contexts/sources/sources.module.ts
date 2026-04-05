import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/infrastructure/database/database.module';
import { NewsApiClient } from '../../shared/infrastructure/dataProvider/newsapi/newsapi.client';
import { NewsApiProvider } from '../../shared/infrastructure/dataProvider/newsapi/newsapi.provider';
import {
  FETCH_SOURCES_COORDINATOR,
  INGEST_SOURCES_REQUEST_VALIDATOR,
  SOURCE_PROVIDERS,
  SOURCES_CATALOG_SERVICE,
  SOURCES_INGESTION_SERVICE,
  SOURCES_PERSISTENCE_SERVICE,
} from './sources.constants';
import { FetchSourcesCoordinator } from './infrastructure/fetch-sources-coordinator/fetch-sources.coordinator';
import { CountryNameResolverService } from './domain/services/country-name-resolver.service';
import { OutletTaxonomyNormalizationService } from './domain/services/outlet-taxonomy-normalization.service';
import { SourceLanguagePolicyService } from './domain/services/source-language-policy.service';
import { IngestSourcesRequestValidatorService } from './application/services/ingest-sources-request-validator.service';
import { SourcesCatalogService } from './application/services/sources-catalog.service';
import { SourcesIngestionOrchestrator } from './application/services/sources-ingestion-orchestrator.service';
import { SourcesPersistenceService } from './application/services/sources-persistence.service';
import { SourcesController } from './presentation/http/controllers/sources.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [SourcesController],
  providers: [
    NewsApiClient,
    NewsApiProvider,
    CountryNameResolverService,
    OutletTaxonomyNormalizationService,
    SourceLanguagePolicyService,
    FetchSourcesCoordinator,
    IngestSourcesRequestValidatorService,
    SourcesCatalogService,
    SourcesPersistenceService,
    SourcesIngestionOrchestrator,
    {
      provide: SOURCE_PROVIDERS,
      useFactory: (newsApiProvider: NewsApiProvider) => [newsApiProvider],
      inject: [NewsApiProvider],
    },
    {
      provide: FETCH_SOURCES_COORDINATOR,
      useExisting: FetchSourcesCoordinator,
    },
    {
      provide: INGEST_SOURCES_REQUEST_VALIDATOR,
      useExisting: IngestSourcesRequestValidatorService,
    },
    {
      provide: SOURCES_CATALOG_SERVICE,
      useExisting: SourcesCatalogService,
    },
    {
      provide: SOURCES_PERSISTENCE_SERVICE,
      useExisting: SourcesPersistenceService,
    },
    {
      provide: SOURCES_INGESTION_SERVICE,
      useExisting: SourcesIngestionOrchestrator,
    },
  ],
})
export class SourcesModule {}

import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/infrastructure/database/database.module';
import { NewsApiClient } from '../../shared/infrastructure/dataProvider/newsapi/newsapi.client';
import { NewsApiProvider } from '../../shared/infrastructure/dataProvider/newsapi/newsapi.provider';
import {
  ARTICLE_BATCH_DEDUPLICATION_SERVICE,
  ARTICLE_CONTENT_SANITIZER,
  ARTICLE_DEDUPLICATION_SERVICE,
  ARTICLE_INDEXABILITY_VALIDATOR,
  ARTICLE_INGESTION_ORCHESTRATOR,
  ARTICLE_INGESTION_SERVICE,
  ARTICLE_MINIMUM_FIELDS_VALIDATOR,
  ARTICLE_PREPARATION_SERVICE,
  ARTICLE_PROVIDERS,
  ARTICLE_URL_CANONICALIZER,
  ARTICLES_PERSISTENCE_SERVICE,
  AUTHOR_NAME_NORMALIZER,
  AUTHOR_RESOLUTION_SERVICE,
  FETCH_NEWS_COORDINATOR,
  INGEST_ARTICLES_REQUEST_VALIDATOR,
  MEDIA_OUTLET_METADATA_SERVICE,
  MEDIA_OUTLET_NAME_NORMALIZER,
  MEDIA_OUTLET_RESOLUTION_SERVICE,
} from './articles.constants';
import { ArticleDeduplicationService } from './application/services/article-deduplication.service';
import { ArticlesPersistenceService } from './application/services/articles-persistence.service';
import { ArticleIngestionOrchestrator } from './application/services/article-ingestion-orchestrator.service';
import { ArticleIngestionService } from './application/services/article-ingestion.service';
import { AuthorResolutionService } from './application/services/author-resolution.service';
import { FetchedArticlePreparationService } from './application/services/fetched-article-preparation.service';
import { FetchNewsCoordinator } from './application/services/fetch-news.coordinator';
import { IngestArticlesRequestValidator } from './application/services/ingest-articles-request-validator.service';
import { MediaOutletMetadataService } from './application/services/media-outlet-metadata.service';
import { MediaOutletResolutionService } from './application/services/media-outlet-resolution.service';
import { ArticleIndexabilityValidator } from './domain/services/article-indexability-validator.service';
import { ArticleContentSanitizer } from './domain/services/article-content-sanitizer.service';
import { ArticleMinimumFieldsValidator } from './domain/services/article-minimum-fields-validator.service';
import { ArticleUrlCanonicalizer } from './domain/services/article-url-canonicalizer.service';
import { ArticlesBatchDeduplicationService } from './domain/services/articles-batch-deduplication.service';
import { AuthorNameNormalizer } from './domain/services/author-name-normalizer.service';
import { MediaOutletNameNormalizer } from './domain/services/media-outlet-name-normalizer.service';
import { ArticlesController } from './presentation/http/controllers/articles.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [ArticlesController],
  providers: [
    ArticleUrlCanonicalizer,
    ArticleContentSanitizer,
    ArticleMinimumFieldsValidator,
    ArticleIndexabilityValidator,
    MediaOutletNameNormalizer,
    AuthorNameNormalizer,
    ArticlesBatchDeduplicationService,
    FetchedArticlePreparationService,
    ArticleDeduplicationService,
    AuthorResolutionService,
    MediaOutletResolutionService,
    MediaOutletMetadataService,
    ArticlesPersistenceService,
    ArticleIngestionOrchestrator,
    ArticleIngestionService,
    IngestArticlesRequestValidator,
    FetchNewsCoordinator,
    NewsApiClient,
    NewsApiProvider,
    {
      provide: ARTICLE_PROVIDERS,
      useFactory: (newsApiProvider: NewsApiProvider) => [newsApiProvider],
      inject: [NewsApiProvider],
    },
    {
      provide: ARTICLE_URL_CANONICALIZER,
      useExisting: ArticleUrlCanonicalizer,
    },
    {
      provide: ARTICLE_CONTENT_SANITIZER,
      useExisting: ArticleContentSanitizer,
    },
    {
      provide: ARTICLE_MINIMUM_FIELDS_VALIDATOR,
      useExisting: ArticleMinimumFieldsValidator,
    },
    {
      provide: ARTICLE_INDEXABILITY_VALIDATOR,
      useExisting: ArticleIndexabilityValidator,
    },
    {
      provide: MEDIA_OUTLET_NAME_NORMALIZER,
      useExisting: MediaOutletNameNormalizer,
    },
    {
      provide: AUTHOR_NAME_NORMALIZER,
      useExisting: AuthorNameNormalizer,
    },
    {
      provide: ARTICLE_BATCH_DEDUPLICATION_SERVICE,
      useExisting: ArticlesBatchDeduplicationService,
    },
    {
      provide: ARTICLE_PREPARATION_SERVICE,
      useExisting: FetchedArticlePreparationService,
    },
    {
      provide: ARTICLE_DEDUPLICATION_SERVICE,
      useExisting: ArticleDeduplicationService,
    },
    {
      provide: AUTHOR_RESOLUTION_SERVICE,
      useExisting: AuthorResolutionService,
    },
    {
      provide: MEDIA_OUTLET_RESOLUTION_SERVICE,
      useExisting: MediaOutletResolutionService,
    },
    {
      provide: MEDIA_OUTLET_METADATA_SERVICE,
      useExisting: MediaOutletMetadataService,
    },
    {
      provide: ARTICLES_PERSISTENCE_SERVICE,
      useExisting: ArticlesPersistenceService,
    },
    {
      provide: FETCH_NEWS_COORDINATOR,
      useExisting: FetchNewsCoordinator,
    },
    {
      provide: ARTICLE_INGESTION_ORCHESTRATOR,
      useExisting: ArticleIngestionOrchestrator,
    },
    {
      provide: ARTICLE_INGESTION_SERVICE,
      useExisting: ArticleIngestionService,
    },
    {
      provide: INGEST_ARTICLES_REQUEST_VALIDATOR,
      useExisting: IngestArticlesRequestValidator,
    },
  ],
})
export class ArticlesModule {}

import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE_UNIT_OF_WORK,
  PERSISTED_ARTICLE_REPOSITORY,
} from '../../../../shared/infrastructure/database/database.constants';
import type { DatabaseUnitOfWorkContract } from '../../../../shared/infrastructure/database/contracts/database-unit-of-work.contract';
import type {
  PersistedArticle,
  PersistedArticleRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-article-repository.contract';
import type { PersistedMediaOutlet } from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-repository.contract';
import type { InfrastructureLoggerContract } from '../../../../shared/infrastructure/logging/contracts/infrastructure-logger.contract';
import {
  INFRASTRUCTURE_LOGGER,
  LOGGING_MODULE_NAMES,
  LOGGING_OPERATIONS,
  LOGGING_STATUSES,
} from '../../../../shared/infrastructure/logging/logging.constants';
import { Article } from '../../domain/entities/article.entity';
import {
  ARTICLE_DEDUPLICATION_SERVICE,
  ARTICLE_INDEXABILITY_VALIDATOR,
  AUTHOR_RESOLUTION_SERVICE,
  MEDIA_OUTLET_METADATA_SERVICE,
  MEDIA_OUTLET_RESOLUTION_SERVICE,
} from '../../articles.constants';
import type { ArticleIndexabilityValidatorContract } from '../../domain/contracts/article-indexability-validator.contract';
import type { ArticleDeduplicationServiceContract } from '../contracts/article-deduplication-service.contract';
import type { ArticlesPersistenceServiceContract } from '../contracts/articles-persistence-service.contract';
import type { AuthorResolutionServiceContract } from '../contracts/author-resolution-service.contract';
import type { MediaOutletMetadataServiceContract } from '../contracts/media-outlet-metadata-service.contract';
import type { MediaOutletResolutionServiceContract } from '../contracts/media-outlet-resolution-service.contract';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

@Injectable()
export class ArticlesPersistenceService
  implements ArticlesPersistenceServiceContract
{
  constructor(
    @Inject(DATABASE_UNIT_OF_WORK)
    private readonly databaseUnitOfWork: DatabaseUnitOfWorkContract,
    @Inject(PERSISTED_ARTICLE_REPOSITORY)
    private readonly persistedArticleRepository: PersistedArticleRepositoryContract,
    @Inject(ARTICLE_DEDUPLICATION_SERVICE)
    private readonly articleDeduplicationService: ArticleDeduplicationServiceContract,
    @Inject(AUTHOR_RESOLUTION_SERVICE)
    private readonly authorResolutionService: AuthorResolutionServiceContract,
    @Inject(MEDIA_OUTLET_RESOLUTION_SERVICE)
    private readonly mediaOutletResolutionService: MediaOutletResolutionServiceContract,
    @Inject(MEDIA_OUTLET_METADATA_SERVICE)
    private readonly mediaOutletMetadataService: MediaOutletMetadataServiceContract,
    @Inject(ARTICLE_INDEXABILITY_VALIDATOR)
    private readonly articleIndexabilityValidator: ArticleIndexabilityValidatorContract,
    @Inject(INFRASTRUCTURE_LOGGER)
    private readonly infrastructureLogger: InfrastructureLoggerContract,
  ) {}

  async persistArticles(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Article[]> {
    if (articles.length === 0) {
      return [];
    }

    return this.databaseUnitOfWork.execute(async () => {
      const newArticles =
        await this.articleDeduplicationService.filterNewArticles(articles);

      if (newArticles.length === 0) {
        return [];
      }

      const authorMap =
        await this.authorResolutionService.loadAuthorMap(newArticles);
      const lookupMaps =
        await this.mediaOutletResolutionService.loadLookupMaps(newArticles);
      const mediaOutletIds =
        this.mediaOutletResolutionService.collectReferencedMediaOutletIds(
          lookupMaps,
        );
      const outletTypesMap =
        await this.mediaOutletMetadataService.loadOutletTypesMap(
          mediaOutletIds,
        );
      const topicsMap =
        await this.mediaOutletMetadataService.loadTopicsMap(mediaOutletIds);

      const persistedArticles: Article[] = [];

      for (const article of newArticles) {
        const mediaOutlet =
          await this.mediaOutletResolutionService.resolveMediaOutlet(
            article,
            lookupMaps,
            outletTypesMap,
          );
        const outletTypes =
          outletTypesMap.get(mediaOutlet.id as string) ?? [];
        const topics = topicsMap.get(mediaOutlet.id as string) ?? [];

        if (!this.articleIndexabilityValidator.isIndexable(outletTypes, topics)) {
          this.logSkippedUnindexableArticle(
            article,
            outletTypes,
            topics,
          );
          continue;
        }

        const author = await this.authorResolutionService.resolveAuthor(
          article,
          authorMap,
        );
        const persistedArticle = await this.persistedArticleRepository.save({
          vectorKey: article.url,
          url: article.url,
          sourceId: article.sourceId,
          title: article.title,
          description: article.description,
          imageUrl: article.imageUrl,
          content: article.content,
          publishedAt: new Date(article.publishedAt),
          ingestedAt: new Date(),
          author,
          mediaOutlet,
        });

        persistedArticles.push(
          this.mapPersistedArticleToDomain(
            persistedArticle,
            mediaOutlet,
            outletTypes,
            topics,
          ),
        );
      }

      return persistedArticles;
    });
  }

  private logSkippedUnindexableArticle(
    article: PreparedFetchedArticleDto,
    outletTypes: string[],
    topics: string[],
  ): void {
    this.infrastructureLogger.warn({
      module: LOGGING_MODULE_NAMES.ARTICLES,
      operation: LOGGING_OPERATIONS.SKIP_UNINDEXABLE_ARTICLES,
      entity: 'article',
      status: LOGGING_STATUSES.SKIPPED,
      key: article.url,
      metadata: {
        sourceId: article.sourceId,
        sourceName: article.sourceName,
        normalizedSourceName: article.normalizedSourceName,
        outletTypes,
        topics,
        missingOutletTypes: outletTypes.length === 0,
        missingTopics: topics.length === 0,
      },
      message:
        'Skipped article because it lacks outletTypes or source-derived topics required for indexing.',
    });
  }

  private mapPersistedArticleToDomain(
    article: PersistedArticle,
    mediaOutlet: PersistedMediaOutlet,
    outletTypes: string[],
    topics: string[],
  ): Article {
    return new Article(
      article.sourceId,
      mediaOutlet.name,
      mediaOutlet.normalizedName,
      outletTypes,
      topics,
      mediaOutlet.country?.code ?? null,
      article.author?.name ?? null,
      article.title,
      article.description,
      article.url,
      article.imageUrl,
      article.publishedAt.toISOString(),
      article.content,
    );
  }
}

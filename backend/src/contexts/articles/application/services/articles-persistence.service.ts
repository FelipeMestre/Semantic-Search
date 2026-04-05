import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE_UNIT_OF_WORK,
  PERSISTED_ARTICLE_REPOSITORY,
  PERSISTED_AUTHOR_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_OUTLET_TYPE_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY,
} from '../../../../shared/infrastructure/database/database.constants';
import type { DatabaseUnitOfWorkContract } from '../../../../shared/infrastructure/database/contracts/database-unit-of-work.contract';
import type {
  PersistedArticle,
  PersistedArticleRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-article-repository.contract';
import type {
  PersistedAuthor,
  PersistedAuthorRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-author-repository.contract';
import type {
  PersistedMediaOutlet,
  PersistedMediaOutletRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-repository.contract';
import type { PersistedMediaOutletOutletTypeRepositoryContract } from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-outlet-type-repository.contract';
import type {
  PersistedMediaOutletSource,
  PersistedMediaOutletSourceRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-source-repository.contract';
import type {
  PersistedMediaOutletSynonym,
  PersistedMediaOutletSynonymRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-synonym-repository.contract';
import type { InfrastructureLoggerContract } from '../../../../shared/infrastructure/logging/contracts/infrastructure-logger.contract';
import {
  INFRASTRUCTURE_LOGGER,
  LOGGING_MODULE_NAMES,
  LOGGING_OPERATIONS,
  LOGGING_STATUSES,
} from '../../../../shared/infrastructure/logging/logging.constants';
import { NEWSAPI_PROVIDER_NAME } from '../../../../shared/infrastructure/dataProvider/newsapi/newsapi.constants';
import {
  normalizeCategorySlug,
  normalizeOutletDomain,
} from '../../../../shared/utils/outlet-normalization.util';
import { Article } from '../../domain/entities/article.entity';
import type { ArticlesPersistenceServiceContract } from '../contracts/articles-persistence-service.contract';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

@Injectable()
export class ArticlesPersistenceService implements ArticlesPersistenceServiceContract {
  constructor(
    @Inject(DATABASE_UNIT_OF_WORK)
    private readonly databaseUnitOfWork: DatabaseUnitOfWorkContract,
    @Inject(PERSISTED_ARTICLE_REPOSITORY)
    private readonly persistedArticleRepository: PersistedArticleRepositoryContract,
    @Inject(PERSISTED_AUTHOR_REPOSITORY)
    private readonly persistedAuthorRepository: PersistedAuthorRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_REPOSITORY)
    private readonly persistedMediaOutletRepository: PersistedMediaOutletRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY)
    private readonly persistedMediaOutletSynonymRepository: PersistedMediaOutletSynonymRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY)
    private readonly persistedMediaOutletSourceRepository: PersistedMediaOutletSourceRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_OUTLET_TYPE_REPOSITORY)
    private readonly persistedMediaOutletOutletTypeRepository: PersistedMediaOutletOutletTypeRepositoryContract,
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
      const newArticles = await this.filterNewArticles(articles);

      if (newArticles.length === 0) {
        return [];
      }

      const authorMap = await this.loadAuthorMap(newArticles);
      const outletMap = await this.loadOutletMap(newArticles);
      const outletByDomainMap = await this.loadOutletByDomainMap(newArticles);
      const synonymMap = await this.loadSynonymMap(newArticles);
      const sourceIdMap = await this.loadSourceIdMap(newArticles);
      const outletTypesMap = await this.loadOutletTypesMap(
        outletMap,
        outletByDomainMap,
        synonymMap,
        sourceIdMap,
      );
      const topicsMap = await this.loadTopicsMap(
        outletMap,
        outletByDomainMap,
        synonymMap,
        sourceIdMap,
      );
      const persistedArticles: Article[] = [];

      for (const article of newArticles) {
        const mediaOutlet = await this.resolveMediaOutlet(
          article,
          outletMap,
          outletByDomainMap,
          synonymMap,
          sourceIdMap,
          outletTypesMap,
        );
        const outletTypes = outletTypesMap.get(mediaOutlet.id as string) ?? [];
        const topics = topicsMap.get(mediaOutlet.id as string) ?? [];

        if (outletTypes.length === 0 || topics.length === 0) {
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
          continue;
        }

        const author = await this.resolveAuthor(article, authorMap);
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

  private async filterNewArticles(
    articles: PreparedFetchedArticleDto[],
  ): Promise<PreparedFetchedArticleDto[]> {
    const existingArticles = await this.persistedArticleRepository.findByUrls(
      articles.map((article) => article.url),
    );
    const existingUrls = new Set(
      existingArticles.map((article) => article.url),
    );

    if (existingUrls.size > 0) {
      this.infrastructureLogger.warn({
        module: LOGGING_MODULE_NAMES.ARTICLES,
        operation: LOGGING_OPERATIONS.SKIP_DUPLICATE_ARTICLES,
        entity: 'article',
        status: LOGGING_STATUSES.SKIPPED,
        count: existingUrls.size,
        metadata: {
          urls: Array.from(existingUrls),
        },
        message: 'Skipped already-persisted articles during ingest.',
      });
    }

    return articles.filter((article) => !existingUrls.has(article.url));
  }

  private async loadAuthorMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedAuthor>> {
    const authors = await this.persistedAuthorRepository.findByNormalizedNames(
      this.getUniqueValues(articles.map((article) => article.normalizedAuthor)),
    );

    return new Map(
      authors.map((author) => [author.normalizedName, author] as const),
    );
  }

  private async loadOutletMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedMediaOutlet>> {
    const outlets =
      await this.persistedMediaOutletRepository.findByNormalizedNames(
        this.getUniqueValues(
          articles.map((article) => article.normalizedSourceName),
        ),
      );

    return new Map(
      outlets.map((outlet) => [outlet.normalizedName, outlet] as const),
    );
  }

  private async loadOutletByDomainMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedMediaOutlet>> {
    const normalizedDomains = this.getUniqueValues(
      articles
        .map((article) => normalizeOutletDomain(article.url))
        .filter((value): value is string => Boolean(value)),
    );

    const outlets =
      await this.persistedMediaOutletRepository.findByNormalizedDomains(
        normalizedDomains,
      );

    return new Map(
      outlets
        .filter((outlet) => Boolean(outlet.normalizedDomain))
        .map((outlet) => [outlet.normalizedDomain as string, outlet] as const),
    );
  }

  private async loadSynonymMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedMediaOutletSynonym>> {
    const synonyms =
      await this.persistedMediaOutletSynonymRepository.findByNormalizedSynonyms(
        this.getUniqueValues(
          articles.map((article) => article.normalizedSourceName),
        ),
      );

    return new Map(
      synonyms.map((synonym) => [synonym.normalizedSynonym, synonym] as const),
    );
  }

  private async loadSourceIdMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedMediaOutletSource>> {
    const sourceIds = this.getUniqueValues(
      articles
        .map((article) => article.sourceId)
        .filter((sourceId): sourceId is string => Boolean(sourceId)),
    );

    const sourceRecords =
      await this.persistedMediaOutletSourceRepository.findByProviderNameAndSourceIds(
        NEWSAPI_PROVIDER_NAME,
        sourceIds,
      );

    return new Map(
      sourceRecords.map(
        (sourceRecord) =>
          [sourceRecord.providerSourceId, sourceRecord] as const,
      ),
    );
  }

  private async loadOutletTypesMap(
    outletMap: Map<string, PersistedMediaOutlet>,
    outletByDomainMap: Map<string, PersistedMediaOutlet>,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
    sourceIdMap: Map<string, PersistedMediaOutletSource>,
  ): Promise<Map<string, string[]>> {
    const mediaOutletIds = this.collectReferencedMediaOutletIds(
      outletMap,
      outletByDomainMap,
      synonymMap,
      sourceIdMap,
    );

    const outletTypeLinks =
      await this.persistedMediaOutletOutletTypeRepository.findByMediaOutletIds(
        mediaOutletIds,
      );

    return outletTypeLinks.reduce((map, relation) => {
      const outletId = relation.mediaOutlet.id as string;
      const outletTypes = map.get(outletId) ?? [];
      outletTypes.push(relation.outletType.slug);
      map.set(outletId, Array.from(new Set(outletTypes)));
      return map;
    }, new Map<string, string[]>());
  }

  private async loadTopicsMap(
    outletMap: Map<string, PersistedMediaOutlet>,
    outletByDomainMap: Map<string, PersistedMediaOutlet>,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
    sourceIdMap: Map<string, PersistedMediaOutletSource>,
  ): Promise<Map<string, string[]>> {
    const mediaOutletIds = this.collectReferencedMediaOutletIds(
      outletMap,
      outletByDomainMap,
      synonymMap,
      sourceIdMap,
    );

    const sourceRecords =
      await this.persistedMediaOutletSourceRepository.findByMediaOutletIds(
        mediaOutletIds,
      );

    return sourceRecords.reduce((map, sourceRecord) => {
      const outletId = sourceRecord.mediaOutlet.id as string;
      const normalizedTopic = normalizeCategorySlug(sourceRecord.rawCategory);

      if (!normalizedTopic) {
        return map;
      }

      const topics = map.get(outletId) ?? [];
      topics.push(normalizedTopic);
      map.set(outletId, Array.from(new Set(topics)));
      return map;
    }, new Map<string, string[]>());
  }

  private collectReferencedMediaOutletIds(
    outletMap: Map<string, PersistedMediaOutlet>,
    outletByDomainMap: Map<string, PersistedMediaOutlet>,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
    sourceIdMap: Map<string, PersistedMediaOutletSource>,
  ): string[] {
    return Array.from(
      new Set(
        [
          ...Array.from(outletMap.values()).map((outlet) => outlet.id),
          ...Array.from(outletByDomainMap.values()).map((outlet) => outlet.id),
          ...Array.from(synonymMap.values()).map(
            (synonym) => synonym.mediaOutlet.id,
          ),
          ...Array.from(sourceIdMap.values()).map(
            (sourceRecord) => sourceRecord.mediaOutlet.id,
          ),
        ].filter((value): value is string => typeof value === 'string'),
      ),
    );
  }

  private async resolveMediaOutlet(
    article: PreparedFetchedArticleDto,
    outletMap: Map<string, PersistedMediaOutlet>,
    outletByDomainMap: Map<string, PersistedMediaOutlet>,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
    sourceIdMap: Map<string, PersistedMediaOutletSource>,
    outletTypesMap: Map<string, string[]>,
  ): Promise<PersistedMediaOutlet> {
    const normalizedArticleDomain = normalizeOutletDomain(article.url);
    const existingBySourceId = article.sourceId
      ? sourceIdMap.get(article.sourceId)?.mediaOutlet
      : null;
    const existingSynonym = synonymMap.get(article.normalizedSourceName);

    if (existingBySourceId) {
      if (!outletMap.has(existingBySourceId.normalizedName)) {
        outletMap.set(existingBySourceId.normalizedName, existingBySourceId);
      }

      if (existingBySourceId.normalizedDomain) {
        outletByDomainMap.set(
          existingBySourceId.normalizedDomain,
          existingBySourceId,
        );
      }

      await this.ensureMediaOutletSynonym(
        article,
        existingBySourceId,
        synonymMap,
      );
      return existingBySourceId;
    }

    if (existingSynonym) {
      return existingSynonym.mediaOutlet;
    }

    const existingOutlet = outletMap.get(article.normalizedSourceName);

    if (existingOutlet) {
      await this.ensureMediaOutletSynonym(article, existingOutlet, synonymMap);
      return existingOutlet;
    }

    if (normalizedArticleDomain) {
      const existingOutletByDomain = outletByDomainMap.get(
        normalizedArticleDomain,
      );

      if (existingOutletByDomain) {
        await this.ensureMediaOutletSynonym(
          article,
          existingOutletByDomain,
          synonymMap,
        );
        return existingOutletByDomain;
      }
    }

    const createdOutlet = await this.persistedMediaOutletRepository.save({
      name: article.sourceName,
      normalizedName: article.normalizedSourceName,
      homepageUrl: article.url,
      normalizedDomain: normalizedArticleDomain,
      country: null,
      outletTypes: [],
    });

    outletMap.set(createdOutlet.normalizedName, createdOutlet);
    outletTypesMap.set(createdOutlet.id as string, []);

    if (createdOutlet.normalizedDomain) {
      outletByDomainMap.set(createdOutlet.normalizedDomain, createdOutlet);
    }

    await this.ensureMediaOutletSynonym(article, createdOutlet, synonymMap);

    return createdOutlet;
  }

  private async ensureMediaOutletSynonym(
    article: PreparedFetchedArticleDto,
    mediaOutlet: PersistedMediaOutlet,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
  ): Promise<void> {
    if (synonymMap.has(article.normalizedSourceName)) {
      return;
    }

    const createdSynonym =
      await this.persistedMediaOutletSynonymRepository.save({
        synonym: article.sourceName,
        normalizedSynonym: article.normalizedSourceName,
        mediaOutlet,
      });

    synonymMap.set(createdSynonym.normalizedSynonym, createdSynonym);
  }

  private async resolveAuthor(
    article: PreparedFetchedArticleDto,
    authorMap: Map<string, PersistedAuthor>,
  ): Promise<PersistedAuthor> {
    const existingAuthor = authorMap.get(article.normalizedAuthor);

    if (existingAuthor) {
      return existingAuthor;
    }

    const createdAuthor = await this.persistedAuthorRepository.save({
      name: article.author,
      normalizedName: article.normalizedAuthor,
    });

    authorMap.set(createdAuthor.normalizedName, createdAuthor);

    return createdAuthor;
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

  private getUniqueValues(values: string[]): string[] {
    return Array.from(new Set(values));
  }
}

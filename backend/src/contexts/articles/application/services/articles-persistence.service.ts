import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE_UNIT_OF_WORK,
  PERSISTED_ARTICLE_REPOSITORY,
  PERSISTED_AUTHOR_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_REPOSITORY,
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
      const synonymMap = await this.loadSynonymMap(newArticles);
      const persistedArticles: Article[] = [];

      for (const article of newArticles) {
        const mediaOutlet = await this.resolveMediaOutlet(
          article,
          outletMap,
          synonymMap,
        );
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
          this.mapPersistedArticleToDomain(persistedArticle),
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

  private async resolveMediaOutlet(
    article: PreparedFetchedArticleDto,
    outletMap: Map<string, PersistedMediaOutlet>,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
  ): Promise<PersistedMediaOutlet> {
    const existingSynonym = synonymMap.get(article.normalizedSourceName);

    if (existingSynonym) {
      return existingSynonym.mediaOutlet;
    }

    const existingOutlet = outletMap.get(article.normalizedSourceName);

    if (existingOutlet) {
      await this.ensureMediaOutletSynonym(article, existingOutlet, synonymMap);

      return existingOutlet;
    }

    const createdOutlet = await this.persistedMediaOutletRepository.save({
      name: article.sourceName,
      normalizedName: article.normalizedSourceName,
    });

    outletMap.set(createdOutlet.normalizedName, createdOutlet);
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

  private mapPersistedArticleToDomain(article: PersistedArticle): Article {
    return new Article(
      article.sourceId,
      article.mediaOutlet.name,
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

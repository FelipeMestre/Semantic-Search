import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import type {
  PersistedArticle,
  PersistedArticleRepositoryContract,
} from '../contracts/persisted-article-repository.contract';
import { INFRASTRUCTURE_LOGGER } from '../../logging/logging.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import { ArticleEntity, type ArticleRecord } from '../entities/article.entity';
import { AuthorEntity } from '../entities/author.entity';
import { MediaOutletEntity } from '../entities/media-outlet.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

@Injectable()
export class PersistedArticleRepository
  extends MikroOrmRepository<PersistedArticle, ArticleRecord>
  implements PersistedArticleRepositoryContract
{
  constructor(
    entityManager: EntityManager,
    @Inject(INFRASTRUCTURE_LOGGER)
    infrastructureLogger: InfrastructureLoggerContract,
  ) {
    super(entityManager, infrastructureLogger, ArticleEntity, 'id', 'article');
  }

  async findByVectorKey(vectorKey: string): Promise<PersistedArticle | null> {
    const persistenceEntity = await this.createBaseQuery()
      .where({ vectorKey })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async findByUrl(url: string): Promise<PersistedArticle | null> {
    const persistenceEntity = await this.createBaseQuery()
      .where({ url })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async findByUrls(urls: string[]): Promise<PersistedArticle[]> {
    if (urls.length === 0) {
      return [];
    }

    const persistenceEntities = await this.createBaseQuery()
      .where({ url: { $in: urls } })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  protected getEntityId(entity: PersistedArticle): string | undefined {
    return entity.id;
  }

  protected toDomain(entity: ArticleRecord): PersistedArticle {
    return {
      id: entity.id,
      vectorKey: entity.vectorKey,
      url: entity.url,
      sourceId: entity.sourceId ?? null,
      title: entity.title,
      description: entity.description ?? null,
      imageUrl: entity.imageUrl ?? null,
      content: entity.content ?? null,
      publishedAt: entity.publishedAt,
      ingestedAt: entity.ingestedAt,
      author: entity.author
        ? {
            id: entity.author.id,
            name: entity.author.name,
            normalizedName: entity.author.normalizedName,
          }
        : null,
      mediaOutlet: {
        id: entity.mediaOutlet.id,
        name: entity.mediaOutlet.name,
        normalizedName: entity.mediaOutlet.normalizedName,
      },
    };
  }

  protected toNewPersistence(entity: PersistedArticle): ArticleRecord {
    return {
      id: entity.id,
      vectorKey: entity.vectorKey,
      url: entity.url,
      sourceId: entity.sourceId ?? null,
      title: entity.title,
      description: entity.description ?? null,
      imageUrl: entity.imageUrl ?? null,
      content: entity.content ?? null,
      publishedAt: entity.publishedAt,
      ingestedAt: entity.ingestedAt,
      author: entity.author
        ? this.entityManager.getReference(
            AuthorEntity,
            entity.author.id as string,
          )
        : null,
      mediaOutlet: this.entityManager.getReference(
        MediaOutletEntity,
        entity.mediaOutlet.id as string,
      ),
    } as ArticleRecord;
  }

  protected updatePersistence(
    target: ArticleRecord,
    source: PersistedArticle,
  ): void {
    target.vectorKey = source.vectorKey;
    target.url = source.url;
    target.sourceId = source.sourceId;
    target.title = source.title;
    target.description = source.description;
    target.imageUrl = source.imageUrl;
    target.content = source.content;
    target.publishedAt = source.publishedAt;
    target.ingestedAt = source.ingestedAt;
    target.author = source.author
      ? this.entityManager.getReference(
          AuthorEntity,
          source.author.id as string,
        )
      : null;
    target.mediaOutlet = this.entityManager.getReference(
      MediaOutletEntity,
      source.mediaOutlet.id as string,
    );
  }

  protected buildLogMetadata(
    entity: PersistedArticle,
  ): Record<string, unknown> {
    return {
      vectorKey: entity.vectorKey,
      url: entity.url,
      title: entity.title,
      sourceId: entity.sourceId,
      authorId: entity.author?.id,
      mediaOutletId: entity.mediaOutlet.id,
    };
  }

  private createBaseQuery() {
    return this.entityManager
      .createQueryBuilder(ArticleEntity, 'article')
      .select('*')
      .leftJoinAndSelect('article.author', 'author')
      .leftJoinAndSelect('article.mediaOutlet', 'mediaOutlet');
  }
}

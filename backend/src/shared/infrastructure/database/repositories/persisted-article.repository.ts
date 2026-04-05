import { Injectable } from '@nestjs/common';
import { type EntityDTO } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { ArticleEntity, type ArticleRecord } from '../entities/article.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

export type PersistedArticleLookupResult = EntityDTO<typeof ArticleEntity>;

@Injectable()
export class PersistedArticleRepository extends MikroOrmRepository<
  ArticleRecord,
  ArticleRecord
> {
  constructor(entityManager: EntityManager) {
    super(entityManager, ArticleEntity, 'id');
  }

  async findByVectorKey(
    vectorKey: string,
  ): Promise<PersistedArticleLookupResult | null> {
    return this.createBaseQuery()
      .where({ vectorKey })
      .execute<PersistedArticleLookupResult>('get');
  }

  async findByUrl(url: string): Promise<PersistedArticleLookupResult | null> {
    return this.createBaseQuery()
      .where({ url })
      .execute<PersistedArticleLookupResult>('get');
  }

  protected getEntityId(entity: ArticleRecord): string {
    return entity.id;
  }

  protected toDomain(entity: ArticleRecord): ArticleRecord {
    return entity;
  }

  protected toNewPersistence(entity: ArticleRecord): ArticleRecord {
    return { ...entity };
  }

  protected updatePersistence(
    target: ArticleRecord,
    source: ArticleRecord,
  ): void {
    Object.assign(target, source);
  }

  private createBaseQuery() {
    return this.entityManager
      .createQueryBuilder(ArticleEntity, 'article')
      .select('*')
      .leftJoinAndSelect('article.author', 'author')
      .leftJoinAndSelect('article.mediaOutlet', 'mediaOutlet');
  }
}

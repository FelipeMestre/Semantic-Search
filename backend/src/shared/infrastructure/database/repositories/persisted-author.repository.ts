import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import type {
  PersistedAuthor,
  PersistedAuthorRepositoryContract,
} from '../contracts/persisted-author-repository.contract';
import { INFRASTRUCTURE_LOGGER } from '../../logging/logging.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import { AuthorEntity, type AuthorRecord } from '../entities/author.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

@Injectable()
export class PersistedAuthorRepository
  extends MikroOrmRepository<PersistedAuthor, AuthorRecord>
  implements PersistedAuthorRepositoryContract
{
  constructor(
    entityManager: EntityManager,
    @Inject(INFRASTRUCTURE_LOGGER)
    infrastructureLogger: InfrastructureLoggerContract,
  ) {
    super(entityManager, infrastructureLogger, AuthorEntity, 'id', 'author');
  }

  async findByNormalizedName(
    normalizedName: string,
  ): Promise<PersistedAuthor | null> {
    const persistenceEntity = await this.entityManager
      .createQueryBuilder(AuthorEntity, 'author')
      .select('*')
      .where({ normalizedName })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async findByNormalizedNames(
    normalizedNames: string[],
  ): Promise<PersistedAuthor[]> {
    if (normalizedNames.length === 0) {
      return [];
    }

    const persistenceEntities = await this.entityManager
      .createQueryBuilder(AuthorEntity, 'author')
      .select('*')
      .where({ normalizedName: { $in: normalizedNames } })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  protected getEntityId(entity: PersistedAuthor): string | undefined {
    return entity.id;
  }

  protected toDomain(entity: AuthorRecord): PersistedAuthor {
    return {
      id: entity.id,
      name: entity.name,
      normalizedName: entity.normalizedName,
    };
  }

  protected toNewPersistence(entity: PersistedAuthor): AuthorRecord {
    return {
      id: entity.id,
      name: entity.name,
      normalizedName: entity.normalizedName,
    } as AuthorRecord;
  }

  protected updatePersistence(
    target: AuthorRecord,
    source: PersistedAuthor,
  ): void {
    target.name = source.name;
    target.normalizedName = source.normalizedName;
  }

  protected buildLogMetadata(entity: PersistedAuthor): Record<string, unknown> {
    return {
      name: entity.name,
      normalizedName: entity.normalizedName,
    };
  }
}

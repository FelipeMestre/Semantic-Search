import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { INFRASTRUCTURE_LOGGER } from '../../logging/logging.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import type {
  PersistedOutletType,
  PersistedOutletTypeRepositoryContract,
} from '../contracts/persisted-outlet-type-repository.contract';
import {
  OutletTypeEntity,
  type OutletTypeRecord,
} from '../entities/outlet-type.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

@Injectable()
export class PersistedOutletTypeRepository
  extends MikroOrmRepository<PersistedOutletType, OutletTypeRecord>
  implements PersistedOutletTypeRepositoryContract
{
  constructor(
    entityManager: EntityManager,
    @Inject(INFRASTRUCTURE_LOGGER)
    infrastructureLogger: InfrastructureLoggerContract,
  ) {
    super(
      entityManager,
      infrastructureLogger,
      OutletTypeEntity,
      'id',
      'outlet-type',
    );
  }

  async findBySlug(slug: string): Promise<PersistedOutletType | null> {
    const persistenceEntity = await this.entityManager
      .createQueryBuilder(OutletTypeEntity, 'outletType')
      .select('*')
      .where({ slug })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async findBySlugs(slugs: string[]): Promise<PersistedOutletType[]> {
    if (slugs.length === 0) {
      return [];
    }

    const persistenceEntities = await this.entityManager
      .createQueryBuilder(OutletTypeEntity, 'outletType')
      .select('*')
      .where({ slug: { $in: slugs } })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  async listAll(): Promise<PersistedOutletType[]> {
    const persistenceEntities = await this.entityManager
      .createQueryBuilder(OutletTypeEntity, 'outletType')
      .select('*')
      .orderBy({ displayName: 'asc' })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  protected getEntityId(entity: PersistedOutletType): string | undefined {
    return entity.id;
  }

  protected toDomain(entity: OutletTypeRecord): PersistedOutletType {
    return {
      id: entity.id,
      slug: entity.slug,
      displayName: entity.displayName,
    };
  }

  protected toNewPersistence(entity: PersistedOutletType): OutletTypeRecord {
    return {
      id: entity.id,
      slug: entity.slug,
      displayName: entity.displayName,
    } as OutletTypeRecord;
  }

  protected updatePersistence(
    target: OutletTypeRecord,
    source: PersistedOutletType,
  ): void {
    target.slug = source.slug;
    target.displayName = source.displayName;
  }

  protected buildLogMetadata(
    entity: PersistedOutletType,
  ): Record<string, unknown> {
    return {
      slug: entity.slug,
      displayName: entity.displayName,
    };
  }
}

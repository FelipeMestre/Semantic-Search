import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import type {
  PersistedMediaOutlet,
  PersistedMediaOutletRepositoryContract,
} from '../contracts/persisted-media-outlet-repository.contract';
import { INFRASTRUCTURE_LOGGER } from '../../logging/logging.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import {
  MediaOutletEntity,
  type MediaOutletRecord,
} from '../entities/media-outlet.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

@Injectable()
export class PersistedMediaOutletRepository
  extends MikroOrmRepository<PersistedMediaOutlet, MediaOutletRecord>
  implements PersistedMediaOutletRepositoryContract
{
  constructor(
    entityManager: EntityManager,
    @Inject(INFRASTRUCTURE_LOGGER)
    infrastructureLogger: InfrastructureLoggerContract,
  ) {
    super(
      entityManager,
      infrastructureLogger,
      MediaOutletEntity,
      'id',
      'media-outlet',
    );
  }

  async findByNormalizedName(
    normalizedName: string,
  ): Promise<PersistedMediaOutlet | null> {
    const persistenceEntity = await this.entityManager
      .createQueryBuilder(MediaOutletEntity, 'mediaOutlet')
      .select('*')
      .where({ normalizedName })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async findByNormalizedNames(
    normalizedNames: string[],
  ): Promise<PersistedMediaOutlet[]> {
    if (normalizedNames.length === 0) {
      return [];
    }

    const persistenceEntities = await this.entityManager
      .createQueryBuilder(MediaOutletEntity, 'mediaOutlet')
      .select('*')
      .where({ normalizedName: { $in: normalizedNames } })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  protected getEntityId(entity: PersistedMediaOutlet): string | undefined {
    return entity.id;
  }

  protected toDomain(entity: MediaOutletRecord): PersistedMediaOutlet {
    return {
      id: entity.id,
      name: entity.name,
      normalizedName: entity.normalizedName,
    };
  }

  protected toNewPersistence(entity: PersistedMediaOutlet): MediaOutletRecord {
    return {
      id: entity.id,
      name: entity.name,
      normalizedName: entity.normalizedName,
    } as MediaOutletRecord;
  }

  protected updatePersistence(
    target: MediaOutletRecord,
    source: PersistedMediaOutlet,
  ): void {
    target.name = source.name;
    target.normalizedName = source.normalizedName;
  }

  protected buildLogMetadata(
    entity: PersistedMediaOutlet,
  ): Record<string, unknown> {
    return {
      name: entity.name,
      normalizedName: entity.normalizedName,
    };
  }
}

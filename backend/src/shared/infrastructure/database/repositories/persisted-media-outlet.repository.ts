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
import { CountryEntity } from '../entities/country.entity';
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
    const persistenceEntity = await this.createBaseQuery()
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

    const persistenceEntities = await this.createBaseQuery()
      .where({ normalizedName: { $in: normalizedNames } })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  async findByNormalizedDomain(
    normalizedDomain: string,
  ): Promise<PersistedMediaOutlet | null> {
    const persistenceEntity = await this.createBaseQuery()
      .where({ normalizedDomain })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async findByNormalizedDomains(
    normalizedDomains: string[],
  ): Promise<PersistedMediaOutlet[]> {
    if (normalizedDomains.length === 0) {
      return [];
    }

    const persistenceEntities = await this.createBaseQuery()
      .where({ normalizedDomain: { $in: normalizedDomains } })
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
      homepageUrl: entity.homepageUrl,
      normalizedDomain: entity.normalizedDomain,
      country: entity.country
        ? {
            id: entity.country.id,
            code: entity.country.code,
            name: entity.country.name,
          }
        : null,
    };
  }

  protected toNewPersistence(entity: PersistedMediaOutlet): MediaOutletRecord {
    return {
      id: entity.id,
      name: entity.name,
      normalizedName: entity.normalizedName,
      homepageUrl: entity.homepageUrl ?? null,
      normalizedDomain: entity.normalizedDomain ?? null,
      country: entity.country?.id
        ? this.entityManager.getReference(CountryEntity, entity.country.id)
        : null,
    } as MediaOutletRecord;
  }

  protected updatePersistence(
    target: MediaOutletRecord,
    source: PersistedMediaOutlet,
  ): void {
    target.name = source.name;
    target.normalizedName = source.normalizedName;
    target.homepageUrl = source.homepageUrl ?? null;
    target.normalizedDomain = source.normalizedDomain ?? null;
    target.country = source.country?.id
      ? this.entityManager.getReference(CountryEntity, source.country.id)
      : null;
  }

  protected buildLogMetadata(
    entity: PersistedMediaOutlet,
  ): Record<string, unknown> {
    return {
      name: entity.name,
      normalizedName: entity.normalizedName,
      homepageUrl: entity.homepageUrl,
      normalizedDomain: entity.normalizedDomain,
      countryCode: entity.country?.code,
    };
  }

  private createBaseQuery() {
    return this.entityManager
      .createQueryBuilder(MediaOutletEntity, 'mediaOutlet')
      .select('*')
      .leftJoinAndSelect('mediaOutlet.country', 'country');
  }
}

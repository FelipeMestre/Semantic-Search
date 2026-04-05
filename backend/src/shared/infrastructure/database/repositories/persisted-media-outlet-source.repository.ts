import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { INFRASTRUCTURE_LOGGER } from '../../logging/logging.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import type {
  PersistedMediaOutletSource,
  PersistedMediaOutletSourceRepositoryContract,
} from '../contracts/persisted-media-outlet-source-repository.contract';
import {
  MediaOutletSourceEntity,
  type MediaOutletSourceRecord,
} from '../entities/media-outlet-source.entity';
import { MediaOutletEntity } from '../entities/media-outlet.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

@Injectable()
export class PersistedMediaOutletSourceRepository
  extends MikroOrmRepository<
    PersistedMediaOutletSource,
    MediaOutletSourceRecord
  >
  implements PersistedMediaOutletSourceRepositoryContract
{
  constructor(
    entityManager: EntityManager,
    @Inject(INFRASTRUCTURE_LOGGER)
    infrastructureLogger: InfrastructureLoggerContract,
  ) {
    super(
      entityManager,
      infrastructureLogger,
      MediaOutletSourceEntity,
      'id',
      'media-outlet-source',
    );
  }

  async listNormalizedDomains(): Promise<string[]> {
    const persistenceEntities = await this.entityManager
      .createQueryBuilder(MediaOutletSourceEntity, 'mediaOutletSource')
      .select('*')
      .where({
        normalizedDomain: { $ne: null },
      })
      .getResultList();

    return Array.from(
      new Set(
        persistenceEntities
          .map((entity) => entity.normalizedDomain)
          .filter(
            (normalizedDomain): normalizedDomain is string =>
              typeof normalizedDomain === 'string' &&
              normalizedDomain.trim().length > 0,
          ),
      ),
    ).sort();
  }

  async findByProviderNameAndSourceId(
    providerName: string,
    providerSourceId: string,
  ): Promise<PersistedMediaOutletSource | null> {
    const persistenceEntity = await this.createBaseQuery()
      .where({ providerName, providerSourceId })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async findByProviderNameAndSourceIds(
    providerName: string,
    providerSourceIds: string[],
  ): Promise<PersistedMediaOutletSource[]> {
    if (providerSourceIds.length === 0) {
      return [];
    }

    const persistenceEntities = await this.createBaseQuery()
      .where({
        providerName,
        providerSourceId: { $in: providerSourceIds },
      })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  async findByMediaOutletIds(
    mediaOutletIds: string[],
  ): Promise<PersistedMediaOutletSource[]> {
    if (mediaOutletIds.length === 0) {
      return [];
    }

    const persistenceEntities = await this.createBaseQuery()
      .where({
        mediaOutlet: { $in: mediaOutletIds },
      })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  protected getEntityId(
    entity: PersistedMediaOutletSource,
  ): string | undefined {
    return entity.id;
  }

  protected toDomain(
    entity: MediaOutletSourceRecord,
  ): PersistedMediaOutletSource {
    return {
      id: entity.id,
      providerName: entity.providerName,
      providerSourceId: entity.providerSourceId,
      name: entity.name,
      normalizedName: entity.normalizedName,
      description: entity.description,
      url: entity.url,
      normalizedDomain: entity.normalizedDomain,
      language: entity.language,
      rawCategory: entity.rawCategory,
      countryCode: entity.countryCode,
      mediaOutlet: {
        id: entity.mediaOutlet.id,
        name: entity.mediaOutlet.name,
        normalizedName: entity.mediaOutlet.normalizedName,
        homepageUrl: entity.mediaOutlet.homepageUrl,
        normalizedDomain: entity.mediaOutlet.normalizedDomain,
        country: entity.mediaOutlet.country
          ? {
              id: entity.mediaOutlet.country.id,
              code: entity.mediaOutlet.country.code,
              name: entity.mediaOutlet.country.name,
            }
          : null,
      },
    };
  }

  protected toNewPersistence(
    entity: PersistedMediaOutletSource,
  ): MediaOutletSourceRecord {
    return {
      id: entity.id,
      providerName: entity.providerName,
      providerSourceId: entity.providerSourceId,
      name: entity.name,
      normalizedName: entity.normalizedName,
      description: entity.description ?? null,
      url: entity.url,
      normalizedDomain: entity.normalizedDomain,
      language: entity.language,
      rawCategory: entity.rawCategory,
      countryCode: entity.countryCode ?? null,
      mediaOutlet: this.entityManager.getReference(
        MediaOutletEntity,
        entity.mediaOutlet.id as string,
      ),
    } as MediaOutletSourceRecord;
  }

  protected updatePersistence(
    target: MediaOutletSourceRecord,
    source: PersistedMediaOutletSource,
  ): void {
    target.providerName = source.providerName;
    target.providerSourceId = source.providerSourceId;
    target.name = source.name;
    target.normalizedName = source.normalizedName;
    target.description = source.description ?? null;
    target.url = source.url;
    target.normalizedDomain = source.normalizedDomain;
    target.language = source.language;
    target.rawCategory = source.rawCategory;
    target.countryCode = source.countryCode ?? null;
    target.mediaOutlet = this.entityManager.getReference(
      MediaOutletEntity,
      source.mediaOutlet.id as string,
    );
  }

  protected buildLogMetadata(
    entity: PersistedMediaOutletSource,
  ): Record<string, unknown> {
    return {
      providerName: entity.providerName,
      providerSourceId: entity.providerSourceId,
      name: entity.name,
      mediaOutletId: entity.mediaOutlet.id,
      mediaOutletName: entity.mediaOutlet.name,
      rawCategory: entity.rawCategory,
      countryCode: entity.countryCode,
    };
  }

  private createBaseQuery() {
    return this.entityManager
      .createQueryBuilder(MediaOutletSourceEntity, 'mediaOutletSource')
      .select('*')
      .leftJoinAndSelect('mediaOutletSource.mediaOutlet', 'mediaOutlet')
      .leftJoinAndSelect('mediaOutlet.country', 'country');
  }
}

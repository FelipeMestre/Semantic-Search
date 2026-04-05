import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { INFRASTRUCTURE_LOGGER } from '../../logging/logging.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import type {
  PersistedMediaOutletOutletType,
  PersistedMediaOutletOutletTypeRepositoryContract,
} from '../contracts/persisted-media-outlet-outlet-type-repository.contract';
import {
  MediaOutletOutletTypeEntity,
  type MediaOutletOutletTypeRecord,
} from '../entities/media-outlet-outlet-type.entity';
import { MediaOutletEntity } from '../entities/media-outlet.entity';
import { OutletTypeEntity } from '../entities/outlet-type.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

@Injectable()
export class PersistedMediaOutletOutletTypeRepository
  extends MikroOrmRepository<
    PersistedMediaOutletOutletType,
    MediaOutletOutletTypeRecord
  >
  implements PersistedMediaOutletOutletTypeRepositoryContract
{
  constructor(
    entityManager: EntityManager,
    @Inject(INFRASTRUCTURE_LOGGER)
    infrastructureLogger: InfrastructureLoggerContract,
  ) {
    super(
      entityManager,
      infrastructureLogger,
      MediaOutletOutletTypeEntity,
      'id',
      'media-outlet-outlet-type',
    );
  }

  async findByMediaOutletId(
    mediaOutletId: string,
  ): Promise<PersistedMediaOutletOutletType[]> {
    const persistenceEntities = await this.createBaseQuery()
      .where({ mediaOutlet: mediaOutletId })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  async findByMediaOutletIds(
    mediaOutletIds: string[],
  ): Promise<PersistedMediaOutletOutletType[]> {
    if (mediaOutletIds.length === 0) {
      return [];
    }

    const persistenceEntities = await this.createBaseQuery()
      .where({ mediaOutlet: { $in: mediaOutletIds } })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  async findByMediaOutletIdAndOutletTypeId(
    mediaOutletId: string,
    outletTypeId: string,
  ): Promise<PersistedMediaOutletOutletType | null> {
    const persistenceEntity = await this.createBaseQuery()
      .where({
        mediaOutlet: mediaOutletId,
        outletType: outletTypeId,
      })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  protected getEntityId(
    entity: PersistedMediaOutletOutletType,
  ): string | undefined {
    return entity.id;
  }

  protected toDomain(
    entity: MediaOutletOutletTypeRecord,
  ): PersistedMediaOutletOutletType {
    return {
      id: entity.id,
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
      outletType: {
        id: entity.outletType.id,
        slug: entity.outletType.slug,
        displayName: entity.outletType.displayName,
      },
    };
  }

  protected toNewPersistence(
    entity: PersistedMediaOutletOutletType,
  ): MediaOutletOutletTypeRecord {
    return {
      id: entity.id,
      mediaOutlet: this.entityManager.getReference(
        MediaOutletEntity,
        entity.mediaOutlet.id as string,
      ),
      outletType: this.entityManager.getReference(
        OutletTypeEntity,
        entity.outletType.id as string,
      ),
    } as MediaOutletOutletTypeRecord;
  }

  protected updatePersistence(
    target: MediaOutletOutletTypeRecord,
    source: PersistedMediaOutletOutletType,
  ): void {
    target.mediaOutlet = this.entityManager.getReference(
      MediaOutletEntity,
      source.mediaOutlet.id as string,
    );
    target.outletType = this.entityManager.getReference(
      OutletTypeEntity,
      source.outletType.id as string,
    );
  }

  protected buildLogMetadata(
    entity: PersistedMediaOutletOutletType,
  ): Record<string, unknown> {
    return {
      mediaOutletId: entity.mediaOutlet.id,
      mediaOutletName: entity.mediaOutlet.name,
      outletTypeId: entity.outletType.id,
      outletTypeSlug: entity.outletType.slug,
    };
  }

  private createBaseQuery() {
    return this.entityManager
      .createQueryBuilder(MediaOutletOutletTypeEntity, 'mediaOutletOutletType')
      .select('*')
      .leftJoinAndSelect('mediaOutletOutletType.mediaOutlet', 'mediaOutlet')
      .leftJoinAndSelect('mediaOutlet.country', 'country')
      .leftJoinAndSelect('mediaOutletOutletType.outletType', 'outletType');
  }
}

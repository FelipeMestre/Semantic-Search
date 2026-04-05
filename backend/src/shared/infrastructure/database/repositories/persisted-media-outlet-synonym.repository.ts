import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import type {
  PersistedMediaOutletSynonym,
  PersistedMediaOutletSynonymRepositoryContract,
} from '../contracts/persisted-media-outlet-synonym-repository.contract';
import { INFRASTRUCTURE_LOGGER } from '../../logging/logging.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import {
  MediaOutletSynonymEntity,
  type MediaOutletSynonymRecord,
} from '../entities/media-outlet-synonym.entity';
import { MediaOutletEntity } from '../entities/media-outlet.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

@Injectable()
export class PersistedMediaOutletSynonymRepository
  extends MikroOrmRepository<
    PersistedMediaOutletSynonym,
    MediaOutletSynonymRecord
  >
  implements PersistedMediaOutletSynonymRepositoryContract
{
  constructor(
    entityManager: EntityManager,
    @Inject(INFRASTRUCTURE_LOGGER)
    infrastructureLogger: InfrastructureLoggerContract,
  ) {
    super(
      entityManager,
      infrastructureLogger,
      MediaOutletSynonymEntity,
      'id',
      'media-outlet-synonym',
    );
  }

  async findByNormalizedSynonym(
    normalizedSynonym: string,
  ): Promise<PersistedMediaOutletSynonym | null> {
    const persistenceEntity = await this.createBaseQuery()
      .where({ normalizedSynonym })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async findByNormalizedSynonyms(
    normalizedSynonyms: string[],
  ): Promise<PersistedMediaOutletSynonym[]> {
    if (normalizedSynonyms.length === 0) {
      return [];
    }

    const persistenceEntities = await this.createBaseQuery()
      .where({ normalizedSynonym: { $in: normalizedSynonyms } })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  protected getEntityId(
    entity: PersistedMediaOutletSynonym,
  ): string | undefined {
    return entity.id;
  }

  protected toDomain(
    entity: MediaOutletSynonymRecord,
  ): PersistedMediaOutletSynonym {
    return {
      id: entity.id,
      synonym: entity.synonym,
      normalizedSynonym: entity.normalizedSynonym,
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
    entity: PersistedMediaOutletSynonym,
  ): MediaOutletSynonymRecord {
    return {
      id: entity.id,
      synonym: entity.synonym,
      normalizedSynonym: entity.normalizedSynonym,
      mediaOutlet: this.entityManager.getReference(
        MediaOutletEntity,
        entity.mediaOutlet.id as string,
      ),
    } as MediaOutletSynonymRecord;
  }

  protected updatePersistence(
    target: MediaOutletSynonymRecord,
    source: PersistedMediaOutletSynonym,
  ): void {
    target.synonym = source.synonym;
    target.normalizedSynonym = source.normalizedSynonym;
    target.mediaOutlet = this.entityManager.getReference(
      MediaOutletEntity,
      source.mediaOutlet.id as string,
    );
  }

  protected buildLogMetadata(
    entity: PersistedMediaOutletSynonym,
  ): Record<string, unknown> {
    return {
      synonym: entity.synonym,
      normalizedSynonym: entity.normalizedSynonym,
      mediaOutletId: entity.mediaOutlet.id,
      mediaOutletName: entity.mediaOutlet.name,
    };
  }

  private createBaseQuery() {
    return this.entityManager
      .createQueryBuilder(MediaOutletSynonymEntity, 'mediaOutletSynonym')
      .select('*')
      .leftJoinAndSelect('mediaOutletSynonym.mediaOutlet', 'mediaOutlet')
      .leftJoinAndSelect('mediaOutlet.country', 'country');
  }
}

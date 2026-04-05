import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { INFRASTRUCTURE_LOGGER } from '../../logging/logging.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import type {
  PersistedCountry,
  PersistedCountryRepositoryContract,
} from '../contracts/persisted-country-repository.contract';
import { CountryEntity, type CountryRecord } from '../entities/country.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

@Injectable()
export class PersistedCountryRepository
  extends MikroOrmRepository<PersistedCountry, CountryRecord>
  implements PersistedCountryRepositoryContract
{
  constructor(
    entityManager: EntityManager,
    @Inject(INFRASTRUCTURE_LOGGER)
    infrastructureLogger: InfrastructureLoggerContract,
  ) {
    super(entityManager, infrastructureLogger, CountryEntity, 'id', 'country');
  }

  async findByCode(code: string): Promise<PersistedCountry | null> {
    const persistenceEntity = await this.entityManager
      .createQueryBuilder(CountryEntity, 'country')
      .select('*')
      .where({ code })
      .getSingleResult();

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async findByCodes(codes: string[]): Promise<PersistedCountry[]> {
    if (codes.length === 0) {
      return [];
    }

    const persistenceEntities = await this.entityManager
      .createQueryBuilder(CountryEntity, 'country')
      .select('*')
      .where({ code: { $in: codes } })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  async listAll(): Promise<PersistedCountry[]> {
    const persistenceEntities = await this.entityManager
      .createQueryBuilder(CountryEntity, 'country')
      .select('*')
      .orderBy({ name: 'asc' })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  protected getEntityId(entity: PersistedCountry): string | undefined {
    return entity.id;
  }

  protected toDomain(entity: CountryRecord): PersistedCountry {
    return {
      id: entity.id,
      code: entity.code,
      name: entity.name,
    };
  }

  protected toNewPersistence(entity: PersistedCountry): CountryRecord {
    return {
      id: entity.id,
      code: entity.code,
      name: entity.name,
    } as CountryRecord;
  }

  protected updatePersistence(
    target: CountryRecord,
    source: PersistedCountry,
  ): void {
    target.code = source.code;
    target.name = source.name;
  }

  protected buildLogMetadata(
    entity: PersistedCountry,
  ): Record<string, unknown> {
    return {
      code: entity.code,
      name: entity.name,
    };
  }
}

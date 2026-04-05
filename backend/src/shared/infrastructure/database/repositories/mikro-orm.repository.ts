import {
  type EntityData,
  type EntityName,
  type FilterQuery,
} from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import type { Repository } from '../contracts/repository.contract';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import {
  LOGGING_MODULE_NAMES,
  LOGGING_OPERATIONS,
  LOGGING_STATUSES,
} from '../../logging/logging.constants';

export abstract class MikroOrmRepository<
  TDomain,
  TPersistence extends object,
  TId = string,
> implements Repository<TDomain, TId> {
  constructor(
    protected readonly entityManager: EntityManager,
    private readonly infrastructureLogger: InfrastructureLoggerContract,
    private readonly entityName: EntityName<TPersistence>,
    private readonly primaryKeyField: keyof TPersistence & string,
    private readonly logEntityName: string,
  ) {}

  async findById(id: TId): Promise<TDomain | null> {
    const persistenceEntity = await this.findPersistenceById(id);

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async save(entity: TDomain): Promise<TDomain> {
    const entityId = this.getEntityId(entity);
    const existingPersistenceEntity =
      entityId === undefined || entityId === null
        ? null
        : await this.findPersistenceById(entityId);

    if (existingPersistenceEntity) {
      this.updatePersistence(existingPersistenceEntity, entity);
      this.entityManager.persist(existingPersistenceEntity);
      await this.entityManager.flush();

      const updatedEntity = this.toDomain(existingPersistenceEntity);

      this.infrastructureLogger.info({
        module: LOGGING_MODULE_NAMES.DATABASE,
        operation: LOGGING_OPERATIONS.UPDATE,
        entity: this.logEntityName,
        status: LOGGING_STATUSES.SUCCEEDED,
        recordId: this.normalizeRecordId(this.getEntityId(updatedEntity)),
        metadata: this.buildLogMetadata(updatedEntity),
      });

      return updatedEntity;
    }

    const createdPersistenceEntity = this.entityManager.create(
      this.entityName,
      this.toNewPersistence(entity) as never,
    );

    this.entityManager.persist(createdPersistenceEntity);
    await this.entityManager.flush();

    const createdEntity = this.toDomain(createdPersistenceEntity);

    this.infrastructureLogger.info({
      module: LOGGING_MODULE_NAMES.DATABASE,
      operation: LOGGING_OPERATIONS.CREATE,
      entity: this.logEntityName,
      status: LOGGING_STATUSES.SUCCEEDED,
      recordId: this.normalizeRecordId(this.getEntityId(createdEntity)),
      metadata: this.buildLogMetadata(createdEntity),
    });

    return createdEntity;
  }

  async saveMany(entities: TDomain[]): Promise<TDomain[]> {
    const savedEntities: TDomain[] = [];

    for (const entity of entities) {
      savedEntities.push(await this.save(entity));
    }

    return savedEntities;
  }

  async deleteById(id: TId): Promise<void> {
    const persistenceEntity = await this.findPersistenceById(id);

    if (!persistenceEntity) {
      return;
    }

    const domainEntity = this.toDomain(persistenceEntity);

    this.entityManager.remove(persistenceEntity);
    await this.entityManager.flush();

    this.infrastructureLogger.info({
      module: LOGGING_MODULE_NAMES.DATABASE,
      operation: LOGGING_OPERATIONS.DELETE,
      entity: this.logEntityName,
      status: LOGGING_STATUSES.SUCCEEDED,
      recordId: this.normalizeRecordId(this.getEntityId(domainEntity)),
      metadata: this.buildLogMetadata(domainEntity),
    });
  }

  protected abstract getEntityId(entity: TDomain): TId | null | undefined;

  protected abstract toDomain(entity: TPersistence): TDomain;

  protected abstract toNewPersistence(
    entity: TDomain,
  ): EntityData<TPersistence>;

  protected abstract updatePersistence(
    target: TPersistence,
    source: TDomain,
  ): void;

  protected buildLogMetadata(entity: TDomain): Record<string, unknown> {
    void entity;
    return {};
  }

  protected async findPersistenceById(id: TId): Promise<TPersistence | null> {
    return this.entityManager.findOne(
      this.entityName,
      this.buildPrimaryKeyWhere(id) as never,
    );
  }

  private buildPrimaryKeyWhere(id: TId): FilterQuery<TPersistence> {
    return {
      [this.primaryKeyField]: id,
    } as FilterQuery<TPersistence>;
  }

  private normalizeRecordId(id: TId | null | undefined): string | undefined {
    if (id === undefined || id === null) {
      return undefined;
    }

    return String(id);
  }
}

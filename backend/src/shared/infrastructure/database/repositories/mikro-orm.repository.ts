import {
  type EntityData,
  type EntityName,
  type FilterQuery,
} from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import type { Repository } from '../contracts/repository.contract';

export abstract class MikroOrmRepository<
  TDomain,
  TPersistence extends object,
  TId = string,
> implements Repository<TDomain, TId> {
  constructor(
    protected readonly entityManager: EntityManager,
    private readonly entityName: EntityName<TPersistence>,
    private readonly primaryKeyField: keyof TPersistence & string,
  ) {}

  async findById(id: TId): Promise<TDomain | null> {
    const persistenceEntity = await this.findPersistenceById(id);

    return persistenceEntity ? this.toDomain(persistenceEntity) : null;
  }

  async save(entity: TDomain): Promise<TDomain> {
    const entityId = this.getEntityId(entity);
    const existingPersistenceEntity = await this.findPersistenceById(entityId);

    if (existingPersistenceEntity) {
      this.updatePersistence(existingPersistenceEntity, entity);
      this.entityManager.persist(existingPersistenceEntity);
      await this.entityManager.flush();

      return this.toDomain(existingPersistenceEntity);
    }

    const createdPersistenceEntity = this.entityManager.create(
      this.entityName,
      this.toNewPersistence(entity) as never,
    );

    this.entityManager.persist(createdPersistenceEntity);
    await this.entityManager.flush();

    return this.toDomain(createdPersistenceEntity);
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

    this.entityManager.remove(persistenceEntity);
    await this.entityManager.flush();
  }

  protected abstract getEntityId(entity: TDomain): TId;

  protected abstract toDomain(entity: TPersistence): TDomain;

  protected abstract toNewPersistence(
    entity: TDomain,
  ): EntityData<TPersistence>;

  protected abstract updatePersistence(
    target: TPersistence,
    source: TDomain,
  ): void;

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
}

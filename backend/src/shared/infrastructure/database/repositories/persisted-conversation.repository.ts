import { Inject, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import type {
  PersistedConversation,
  PersistedConversationRepositoryContract,
} from '../contracts/persisted-conversation-repository.contract';
import { INFRASTRUCTURE_LOGGER } from '../../logging/logging.constants';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import {
  ConversationEntity,
  type ConversationRecord,
} from '../entities/conversation.entity';
import { MikroOrmRepository } from './mikro-orm.repository';

@Injectable()
export class PersistedConversationRepository
  extends MikroOrmRepository<PersistedConversation, ConversationRecord>
  implements PersistedConversationRepositoryContract
{
  constructor(
    entityManager: EntityManager,
    @Inject(INFRASTRUCTURE_LOGGER)
    infrastructureLogger: InfrastructureLoggerContract,
  ) {
    super(
      entityManager,
      infrastructureLogger,
      ConversationEntity,
      'id',
      'conversation',
    );
  }

  async findByUserId(userId: string): Promise<PersistedConversation[]> {
    const persistenceEntities = await this.entityManager
      .createQueryBuilder(ConversationEntity, 'conversation')
      .select('*')
      .where({ userId })
      .orderBy({ createdAt: 'DESC' })
      .getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  async findAllOrderedByDate(
    limit?: number,
    offset?: number,
  ): Promise<PersistedConversation[]> {
    const queryBuilder = this.entityManager
      .createQueryBuilder(ConversationEntity, 'conversation')
      .select('*')
      .orderBy({ createdAt: 'DESC' });

    if (offset !== undefined) {
      queryBuilder.offset(offset);
    }

    if (limit !== undefined) {
      queryBuilder.limit(limit);
    }

    const persistenceEntities = await queryBuilder.getResultList();

    return persistenceEntities.map((entity) => this.toDomain(entity));
  }

  async countAll(): Promise<number> {
    const result = await this.entityManager
      .createQueryBuilder(ConversationEntity, 'conversation')
      .count()
      .execute('get');

    return Number(result.count);
  }

  protected getEntityId(
    entity: PersistedConversation,
  ): string | undefined {
    return entity.id;
  }

  protected toDomain(entity: ConversationRecord): PersistedConversation {
    return {
      id: entity.id,
      title: entity.title ?? null,
      status: entity.status,
      prompt: entity.prompt ?? null,
      filters: (entity.filters as Record<string, unknown>) ?? {},
      refinements: (entity.refinements as string[]) ?? [],
      resultSnapshot: entity.resultSnapshot ?? null,
      userId: entity.userId ?? null,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  protected toNewPersistence(
    entity: PersistedConversation,
  ): ConversationRecord {
    return {
      id: entity.id,
      title: entity.title,
      status: entity.status,
      prompt: entity.prompt,
      filters: entity.filters,
      refinements: entity.refinements,
      resultSnapshot: entity.resultSnapshot as object | null | undefined,
      userId: entity.userId,
    } as unknown as ConversationRecord;
  }

  protected updatePersistence(
    target: ConversationRecord,
    source: PersistedConversation,
  ): void {
    target.title = source.title;
    target.status = source.status;
    target.prompt = source.prompt;
    target.filters = source.filters;
    target.refinements = source.refinements as string[];
    target.resultSnapshot = source.resultSnapshot as object | null | undefined;
    target.userId = source.userId;
  }

  protected buildLogMetadata(
    entity: PersistedConversation,
  ): Record<string, unknown> {
    return {
      title: entity.title,
      status: entity.status,
      userId: entity.userId,
    };
  }
}

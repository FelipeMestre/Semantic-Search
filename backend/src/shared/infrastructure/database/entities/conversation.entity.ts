import { type InferEntity, defineEntity, p } from '@mikro-orm/core';
import { DATABASE_DEFAULT_SQL } from '../database.constants';

export const ConversationEntity = defineEntity({
  name: 'PersistedConversation',
  tableName: 'conversations',
  properties: {
    id: p.uuid().primary().defaultRaw(DATABASE_DEFAULT_SQL.UUID),
    title: p.text().nullable(),
    status: p.text().default('draft'),
    prompt: p.text().nullable(),
    filters: p.type(Object).columnType('jsonb').nullable().default('{}'),
    refinements: p
      .type(Array)
      .columnType('jsonb')
      .default('[]'),
    resultSnapshot: p
      .type(Object)
      .fieldName('result_snapshot')
      .columnType('jsonb')
      .nullable(),
    userId: p.uuid().fieldName('user_id').nullable(),
    createdAt: p
      .datetime()
      .fieldName('created_at')
      .columnType('timestamptz')
      .onCreate(() => new Date())
      .defaultRaw(DATABASE_DEFAULT_SQL.NOW),
    updatedAt: p
      .datetime()
      .fieldName('updated_at')
      .columnType('timestamptz')
      .onCreate(() => new Date())
      .onUpdate(() => new Date())
      .defaultRaw(DATABASE_DEFAULT_SQL.NOW),
  },
});

export type ConversationRecord = InferEntity<typeof ConversationEntity>;

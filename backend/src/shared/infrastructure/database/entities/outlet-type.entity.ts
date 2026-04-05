import { type InferEntity, defineEntity, p } from '@mikro-orm/core';
import { DATABASE_DEFAULT_SQL } from '../database.constants';

export const OutletTypeEntity = defineEntity({
  name: 'OutletType',
  tableName: 'outlet_types',
  properties: {
    id: p.uuid().primary().defaultRaw(DATABASE_DEFAULT_SQL.UUID),
    slug: p.text().unique(),
    displayName: p.text().fieldName('display_name'),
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

export type OutletTypeRecord = InferEntity<typeof OutletTypeEntity>;

import { type InferEntity, defineEntity, p } from '@mikro-orm/core';
import { DATABASE_DEFAULT_SQL } from '../database.constants';

export const CountryEntity = defineEntity({
  name: 'Country',
  tableName: 'countries',
  properties: {
    id: p.uuid().primary().defaultRaw(DATABASE_DEFAULT_SQL.UUID),
    code: p.text().unique(),
    name: p.text(),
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

export type CountryRecord = InferEntity<typeof CountryEntity>;

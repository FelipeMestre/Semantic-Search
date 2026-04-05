import { type InferEntity, defineEntity, p } from '@mikro-orm/core';
import { DATABASE_DEFAULT_SQL } from '../database.constants';
import { CountryEntity } from './country.entity';

export const MediaOutletEntity = defineEntity({
  name: 'MediaOutlet',
  tableName: 'media_outlets',
  properties: {
    id: p.uuid().primary().defaultRaw(DATABASE_DEFAULT_SQL.UUID),
    name: p.text(),
    normalizedName: p.text().fieldName('normalized_name').unique(),
    homepageUrl: p.text().fieldName('homepage_url').nullable(),
    normalizedDomain: p
      .text()
      .fieldName('normalized_domain')
      .unique()
      .nullable(),
    country: () =>
      p
        .manyToOne(CountryEntity)
        .joinColumn('country_id')
        .deleteRule('set null')
        .nullable(),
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

export type MediaOutletRecord = InferEntity<typeof MediaOutletEntity>;

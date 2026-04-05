import { type InferEntity, defineEntity, p } from '@mikro-orm/core';
import { DATABASE_DEFAULT_SQL } from '../database.constants';
import { MediaOutletEntity } from './media-outlet.entity';

export const MediaOutletSourceEntity = defineEntity({
  name: 'MediaOutletSource',
  tableName: 'media_outlet_sources',
  properties: {
    id: p.uuid().primary().defaultRaw(DATABASE_DEFAULT_SQL.UUID),
    providerName: p.text().fieldName('provider_name'),
    providerSourceId: p.text().fieldName('provider_source_id'),
    name: p.text(),
    normalizedName: p.text().fieldName('normalized_name'),
    description: p.text().nullable(),
    url: p.text(),
    normalizedDomain: p.text().fieldName('normalized_domain'),
    language: p.text(),
    rawCategory: p.text().fieldName('raw_category'),
    countryCode: p.text().fieldName('country_code').nullable(),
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
    mediaOutlet: () =>
      p
        .manyToOne(MediaOutletEntity)
        .joinColumn('media_outlet_id')
        .deleteRule('restrict'),
  },
});

export type MediaOutletSourceRecord = InferEntity<
  typeof MediaOutletSourceEntity
>;

import { type InferEntity, defineEntity, p } from '@mikro-orm/core';
import { DATABASE_DEFAULT_SQL } from '../database.constants';
import { MediaOutletEntity } from './media-outlet.entity';

export const MediaOutletSynonymEntity = defineEntity({
  name: 'MediaOutletSynonym',
  tableName: 'media_outlet_synonyms',
  properties: {
    id: p.uuid().primary().defaultRaw(DATABASE_DEFAULT_SQL.UUID),
    synonym: p.text(),
    normalizedSynonym: p.text().fieldName('normalized_synonym').unique(),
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

export type MediaOutletSynonymRecord = InferEntity<
  typeof MediaOutletSynonymEntity
>;

import { type InferEntity, defineEntity, p } from '@mikro-orm/core';
import { DATABASE_DEFAULT_SQL } from '../database.constants';
import { MediaOutletEntity } from './media-outlet.entity';
import { OutletTypeEntity } from './outlet-type.entity';

export const MediaOutletOutletTypeEntity = defineEntity({
  name: 'MediaOutletOutletType',
  tableName: 'media_outlet_outlet_types',
  properties: {
    id: p.uuid().primary().defaultRaw(DATABASE_DEFAULT_SQL.UUID),
    createdAt: p
      .datetime()
      .fieldName('created_at')
      .columnType('timestamptz')
      .onCreate(() => new Date())
      .defaultRaw(DATABASE_DEFAULT_SQL.NOW),
    mediaOutlet: () =>
      p
        .manyToOne(MediaOutletEntity)
        .joinColumn('media_outlet_id')
        .deleteRule('restrict'),
    outletType: () =>
      p
        .manyToOne(OutletTypeEntity)
        .joinColumn('outlet_type_id')
        .deleteRule('restrict'),
  },
});

export type MediaOutletOutletTypeRecord = InferEntity<
  typeof MediaOutletOutletTypeEntity
>;

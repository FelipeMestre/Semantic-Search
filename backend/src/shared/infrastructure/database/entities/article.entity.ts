import { type InferEntity, defineEntity, p } from '@mikro-orm/core';
import { DATABASE_DEFAULT_SQL } from '../database.constants';
import { AuthorEntity } from './author.entity';
import { MediaOutletEntity } from './media-outlet.entity';

export const ArticleEntity = defineEntity({
  name: 'PersistedArticle',
  tableName: 'articles',
  properties: {
    id: p.uuid().primary().defaultRaw(DATABASE_DEFAULT_SQL.UUID),
    vectorKey: p.text().fieldName('vector_key').unique(),
    url: p.text().unique(),
    sourceId: p.text().fieldName('source_id').nullable(),
    title: p.text(),
    description: p.text().nullable(),
    imageUrl: p.text().fieldName('image_url').nullable(),
    content: p.text().nullable(),
    publishedAt: p
      .datetime()
      .fieldName('published_at')
      .columnType('timestamptz'),
    ingestedAt: p.datetime().fieldName('ingested_at').columnType('timestamptz'),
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
    author: () =>
      p
        .manyToOne(AuthorEntity)
        .joinColumn('author_id')
        .nullable()
        .deleteRule('set null'),
    mediaOutlet: () =>
      p
        .manyToOne(MediaOutletEntity)
        .joinColumn('media_outlet_id')
        .deleteRule('restrict'),
  },
});

export type ArticleRecord = InferEntity<typeof ArticleEntity>;

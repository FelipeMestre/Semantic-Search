import { Migration } from '@mikro-orm/migrations';

export class Migration20260405000000InitialArticlesStorage extends Migration {
  override async up(): Promise<void> {
    this.addSql('create extension if not exists "pgcrypto";');

    this.addSql(`
      create table "authors" (
        "id" uuid not null default gen_random_uuid(),
        "name" text not null,
        "normalized_name" text not null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        constraint "authors_pkey" primary key ("id")
      );
    `);
    this.addSql(
      'create unique index "authors_normalized_name_unique" on "authors" ("normalized_name");',
    );

    this.addSql(`
      create table "media_outlets" (
        "id" uuid not null default gen_random_uuid(),
        "name" text not null,
        "normalized_name" text not null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        constraint "media_outlets_pkey" primary key ("id")
      );
    `);
    this.addSql(
      'create unique index "media_outlets_normalized_name_unique" on "media_outlets" ("normalized_name");',
    );

    this.addSql(`
      create table "articles" (
        "id" uuid not null default gen_random_uuid(),
        "vector_key" text not null,
        "url" text not null,
        "source_id" text null,
        "title" text not null,
        "description" text null,
        "image_url" text null,
        "content" text null,
        "published_at" timestamptz not null,
        "ingested_at" timestamptz not null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        "author_id" uuid null,
        "media_outlet_id" uuid not null,
        constraint "articles_pkey" primary key ("id"),
        constraint "articles_author_id_foreign" foreign key ("author_id") references "authors" ("id") on update cascade on delete set null,
        constraint "articles_media_outlet_id_foreign" foreign key ("media_outlet_id") references "media_outlets" ("id") on update cascade on delete restrict
      );
    `);
    this.addSql(
      'create unique index "articles_vector_key_unique" on "articles" ("vector_key");',
    );
    this.addSql(
      'create unique index "articles_url_unique" on "articles" ("url");',
    );
    this.addSql(
      'create index "articles_author_id_index" on "articles" ("author_id");',
    );
    this.addSql(
      'create index "articles_media_outlet_id_index" on "articles" ("media_outlet_id");',
    );
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists "articles" cascade;');
    this.addSql('drop table if exists "authors" cascade;');
    this.addSql('drop table if exists "media_outlets" cascade;');
  }
}

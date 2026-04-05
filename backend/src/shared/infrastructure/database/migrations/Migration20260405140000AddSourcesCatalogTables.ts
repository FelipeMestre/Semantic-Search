import { Migration } from '@mikro-orm/migrations';

export class Migration20260405140000AddSourcesCatalogTables extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      create table "countries" (
        "id" uuid not null default gen_random_uuid(),
        "code" text not null,
        "name" text not null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        constraint "countries_pkey" primary key ("id")
      );
    `);
    this.addSql(
      'create unique index "countries_code_unique" on "countries" ("code");',
    );

    this.addSql(`
      create table "outlet_types" (
        "id" uuid not null default gen_random_uuid(),
        "slug" text not null,
        "display_name" text not null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        constraint "outlet_types_pkey" primary key ("id")
      );
    `);
    this.addSql(
      'create unique index "outlet_types_slug_unique" on "outlet_types" ("slug");',
    );

    this.addSql(
      'alter table "media_outlets" add column "homepage_url" text null;',
    );
    this.addSql(
      'alter table "media_outlets" add column "normalized_domain" text null;',
    );
    this.addSql(
      'alter table "media_outlets" add column "country_id" uuid null;',
    );
    this.addSql(
      'alter table "media_outlets" add constraint "media_outlets_country_id_foreign" foreign key ("country_id") references "countries" ("id") on update cascade on delete set null;',
    );
    this.addSql(
      'create unique index "media_outlets_normalized_domain_unique" on "media_outlets" ("normalized_domain");',
    );
    this.addSql(
      'create index "media_outlets_country_id_index" on "media_outlets" ("country_id");',
    );

    this.addSql(`
      create table "media_outlet_sources" (
        "id" uuid not null default gen_random_uuid(),
        "provider_name" text not null,
        "provider_source_id" text not null,
        "name" text not null,
        "normalized_name" text not null,
        "description" text null,
        "url" text not null,
        "normalized_domain" text not null,
        "language" text not null,
        "raw_category" text not null,
        "country_code" text null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        "media_outlet_id" uuid not null,
        constraint "media_outlet_sources_pkey" primary key ("id"),
        constraint "media_outlet_sources_media_outlet_id_foreign" foreign key ("media_outlet_id") references "media_outlets" ("id") on update cascade on delete restrict
      );
    `);
    this.addSql(
      'create unique index "media_outlet_sources_provider_name_provider_source_id_unique" on "media_outlet_sources" ("provider_name", "provider_source_id");',
    );
    this.addSql(
      'create index "media_outlet_sources_media_outlet_id_index" on "media_outlet_sources" ("media_outlet_id");',
    );
    this.addSql(
      'create index "media_outlet_sources_normalized_name_index" on "media_outlet_sources" ("normalized_name");',
    );
    this.addSql(
      'create index "media_outlet_sources_normalized_domain_index" on "media_outlet_sources" ("normalized_domain");',
    );

    this.addSql(`
      create table "media_outlet_outlet_types" (
        "id" uuid not null default gen_random_uuid(),
        "created_at" timestamptz not null default now(),
        "media_outlet_id" uuid not null,
        "outlet_type_id" uuid not null,
        constraint "media_outlet_outlet_types_pkey" primary key ("id"),
        constraint "media_outlet_outlet_types_media_outlet_id_foreign" foreign key ("media_outlet_id") references "media_outlets" ("id") on update cascade on delete restrict,
        constraint "media_outlet_outlet_types_outlet_type_id_foreign" foreign key ("outlet_type_id") references "outlet_types" ("id") on update cascade on delete restrict
      );
    `);
    this.addSql(
      'create index "media_outlet_outlet_types_media_outlet_id_index" on "media_outlet_outlet_types" ("media_outlet_id");',
    );
    this.addSql(
      'create index "media_outlet_outlet_types_outlet_type_id_index" on "media_outlet_outlet_types" ("outlet_type_id");',
    );
    this.addSql(
      'create unique index "media_outlet_outlet_types_media_outlet_id_outlet_type_id_unique" on "media_outlet_outlet_types" ("media_outlet_id", "outlet_type_id");',
    );
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists "media_outlet_outlet_types" cascade;');
    this.addSql('drop table if exists "media_outlet_sources" cascade;');
    this.addSql('drop table if exists "outlet_types" cascade;');

    this.addSql(
      'drop index if exists "media_outlets_normalized_domain_unique";',
    );
    this.addSql('drop index if exists "media_outlets_country_id_index";');
    this.addSql(
      'alter table "media_outlets" drop constraint if exists "media_outlets_country_id_foreign";',
    );
    this.addSql(
      'alter table "media_outlets" drop column if exists "country_id";',
    );
    this.addSql(
      'alter table "media_outlets" drop column if exists "normalized_domain";',
    );
    this.addSql(
      'alter table "media_outlets" drop column if exists "homepage_url";',
    );

    this.addSql('drop table if exists "countries" cascade;');
  }
}

import { Migration } from '@mikro-orm/migrations';

export class Migration20260405010000AddMediaOutletSynonyms extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      create table "media_outlet_synonyms" (
        "id" uuid not null default gen_random_uuid(),
        "synonym" text not null,
        "normalized_synonym" text not null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        "media_outlet_id" uuid not null,
        constraint "media_outlet_synonyms_pkey" primary key ("id"),
        constraint "media_outlet_synonyms_media_outlet_id_foreign" foreign key ("media_outlet_id") references "media_outlets" ("id") on update cascade on delete restrict
      );
    `);
    this.addSql(
      'create unique index "media_outlet_synonyms_normalized_synonym_unique" on "media_outlet_synonyms" ("normalized_synonym");',
    );
    this.addSql(
      'create index "media_outlet_synonyms_media_outlet_id_index" on "media_outlet_synonyms" ("media_outlet_id");',
    );

    this.addSql(`
      insert into "media_outlets" ("name", "normalized_name")
      values
        ('Reuters', 'reuters'),
        ('Associated Press', 'associated press'),
        ('The New York Times', 'the new york times'),
        ('The Wall Street Journal', 'the wall street journal'),
        ('BBC News', 'bbc news'),
        ('CNN', 'cnn')
      on conflict ("normalized_name") do nothing;
    `);

    this.addSql(`
      insert into "media_outlet_synonyms" ("synonym", "normalized_synonym", "media_outlet_id")
      values
        ('Reuters', 'reuters', (select "id" from "media_outlets" where "normalized_name" = 'reuters')),
        ('Reuters.com', 'reuters com', (select "id" from "media_outlets" where "normalized_name" = 'reuters')),
        ('Associated Press', 'associated press', (select "id" from "media_outlets" where "normalized_name" = 'associated press')),
        ('AP', 'ap', (select "id" from "media_outlets" where "normalized_name" = 'associated press')),
        ('AP News', 'ap news', (select "id" from "media_outlets" where "normalized_name" = 'associated press')),
        ('The New York Times', 'the new york times', (select "id" from "media_outlets" where "normalized_name" = 'the new york times')),
        ('New York Times', 'new york times', (select "id" from "media_outlets" where "normalized_name" = 'the new york times')),
        ('NYTimes', 'nytimes', (select "id" from "media_outlets" where "normalized_name" = 'the new york times')),
        ('The Wall Street Journal', 'the wall street journal', (select "id" from "media_outlets" where "normalized_name" = 'the wall street journal')),
        ('Wall Street Journal', 'wall street journal', (select "id" from "media_outlets" where "normalized_name" = 'the wall street journal')),
        ('WSJ', 'wsj', (select "id" from "media_outlets" where "normalized_name" = 'the wall street journal')),
        ('WSJ.com', 'wsj com', (select "id" from "media_outlets" where "normalized_name" = 'the wall street journal')),
        ('BBC News', 'bbc news', (select "id" from "media_outlets" where "normalized_name" = 'bbc news')),
        ('BBC', 'bbc', (select "id" from "media_outlets" where "normalized_name" = 'bbc news')),
        ('BBC.com', 'bbc com', (select "id" from "media_outlets" where "normalized_name" = 'bbc news')),
        ('CNN', 'cnn', (select "id" from "media_outlets" where "normalized_name" = 'cnn')),
        ('CNN.com', 'cnn com', (select "id" from "media_outlets" where "normalized_name" = 'cnn'))
      on conflict ("normalized_synonym") do nothing;
    `);
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists "media_outlet_synonyms" cascade;');
  }
}

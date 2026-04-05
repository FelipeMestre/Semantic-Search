import { Migration } from '@mikro-orm/migrations';

export class Migration20260406000000CreateConversations extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      create table "conversations" (
        "id" uuid not null default gen_random_uuid(),
        "title" text null,
        "status" text not null default 'draft',
        "prompt" text null,
        "filters" jsonb null default '{}',
        "result_snapshot" jsonb null,
        "user_id" uuid null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        constraint "conversations_pkey" primary key ("id")
      );
    `);
    this.addSql(
      'create index "conversations_user_id_index" on "conversations" ("user_id");',
    );
    this.addSql(
      'create index "conversations_status_index" on "conversations" ("status");',
    );
    this.addSql(
      'create index "conversations_created_at_index" on "conversations" ("created_at" desc);',
    );
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists "conversations" cascade;');
  }
}

import { Migration } from '@mikro-orm/migrations';

export class Migration20260406010000AddRefinementsToConversations extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table "conversations" add column "refinements" jsonb not null default '[]';`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      'alter table "conversations" drop column if exists "refinements";',
    );
  }
}

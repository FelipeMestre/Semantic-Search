import { join } from 'node:path';
import { Migrator } from '@mikro-orm/migrations';
import { defineConfig, PostgreSqlDriver } from '@mikro-orm/postgresql';
import {
  DATABASE_ENVIRONMENT_VARIABLES,
  DATABASE_ERROR_MESSAGES,
  DATABASE_MIKRO_ORM_PATHS,
} from './database.constants';
import { ArticleEntity } from './entities/article.entity';
import { AuthorEntity } from './entities/author.entity';
import { MediaOutletEntity } from './entities/media-outlet.entity';

const databaseUrl = process.env[DATABASE_ENVIRONMENT_VARIABLES.DATABASE_URL];

if (!databaseUrl) {
  throw new Error(DATABASE_ERROR_MESSAGES.MISSING_DATABASE_URL);
}

export const databaseConfig = defineConfig({
  driver: PostgreSqlDriver,
  clientUrl: databaseUrl,
  entities: [
    ArticleEntity,
    AuthorEntity,
    MediaOutletEntity,
    join(process.cwd(), DATABASE_MIKRO_ORM_PATHS.ENTITIES_JS),
  ],
  entitiesTs: [join(process.cwd(), DATABASE_MIKRO_ORM_PATHS.ENTITIES_TS)],
  extensions: [Migrator],
  migrations: {
    path: join(process.cwd(), DATABASE_MIKRO_ORM_PATHS.MIGRATIONS_JS),
    pathTs: join(process.cwd(), DATABASE_MIKRO_ORM_PATHS.MIGRATIONS_TS),
    transactional: true,
    allOrNothing: true,
    emit: 'ts',
    dropTables: false,
    safe: false,
  },
});

export default databaseConfig;

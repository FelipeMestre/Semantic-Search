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
import { ConversationEntity } from './entities/conversation.entity';
import { CountryEntity } from './entities/country.entity';
import { MediaOutletOutletTypeEntity } from './entities/media-outlet-outlet-type.entity';
import { MediaOutletSourceEntity } from './entities/media-outlet-source.entity';
import { MediaOutletEntity } from './entities/media-outlet.entity';
import { MediaOutletSynonymEntity } from './entities/media-outlet-synonym.entity';
import { OutletTypeEntity } from './entities/outlet-type.entity';

const databaseUrl =
  process.env[DATABASE_ENVIRONMENT_VARIABLES.DATABASE_SERVICE_URL];

if (!databaseUrl) {
  throw new Error(DATABASE_ERROR_MESSAGES.MISSING_DATABASE_SERVICE_URL);
}

export const databaseConfig = defineConfig({
  driver: PostgreSqlDriver,
  clientUrl: databaseUrl,
  entities: [
    ArticleEntity,
    AuthorEntity,
    ConversationEntity,
    CountryEntity,
    OutletTypeEntity,
    MediaOutletEntity,
    MediaOutletSynonymEntity,
    MediaOutletSourceEntity,
    MediaOutletOutletTypeEntity,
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

export const DATABASE_UNIT_OF_WORK = Symbol('DATABASE_UNIT_OF_WORK');
export const PERSISTED_ARTICLE_REPOSITORY = Symbol(
  'PERSISTED_ARTICLE_REPOSITORY',
);
export const PERSISTED_AUTHOR_REPOSITORY = Symbol(
  'PERSISTED_AUTHOR_REPOSITORY',
);
export const PERSISTED_MEDIA_OUTLET_REPOSITORY = Symbol(
  'PERSISTED_MEDIA_OUTLET_REPOSITORY',
);
export const PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY = Symbol(
  'PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY',
);
export const PERSISTED_CONVERSATION_REPOSITORY = Symbol(
  'PERSISTED_CONVERSATION_REPOSITORY',
);
export const PERSISTED_COUNTRY_REPOSITORY = Symbol(
  'PERSISTED_COUNTRY_REPOSITORY',
);
export const PERSISTED_OUTLET_TYPE_REPOSITORY = Symbol(
  'PERSISTED_OUTLET_TYPE_REPOSITORY',
);
export const PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY = Symbol(
  'PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY',
);
export const PERSISTED_MEDIA_OUTLET_OUTLET_TYPE_REPOSITORY = Symbol(
  'PERSISTED_MEDIA_OUTLET_OUTLET_TYPE_REPOSITORY',
);

export const DATABASE_ENVIRONMENT_VARIABLES = {
  DATABASE_SERVICE_URL: 'DATABASE_SERVICE_URL',
} as const;

export const DATABASE_MIKRO_ORM_PATHS = {
  ENTITIES_TS: 'src/shared/infrastructure/database/entities',
  ENTITIES_JS: 'dist/shared/infrastructure/database/entities',
  MIGRATIONS_TS: 'src/shared/infrastructure/database/migrations',
  MIGRATIONS_JS: 'dist/shared/infrastructure/database/migrations',
} as const;

export const DATABASE_DEFAULT_SQL = {
  UUID: 'gen_random_uuid()',
  NOW: 'now()',
} as const;

export const DATABASE_ERROR_MESSAGES = {
  MISSING_DATABASE_SERVICE_URL:
    'DATABASE_SERVICE_URL environment variable is required to configure MikroORM.',
} as const;

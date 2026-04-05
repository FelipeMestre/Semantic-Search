export const EMBEDDINGS_PROVIDER_TOKEN_DESCRIPTION = 'EMBEDDINGS_PROVIDER';

export const EMBEDDINGS_PROVIDER = Symbol(
  EMBEDDINGS_PROVIDER_TOKEN_DESCRIPTION,
);

export const OPENAI_EMBEDDINGS_PROVIDER_NAME = 'openai';
export const OPENAI_EMBEDDINGS_MODEL = 'text-embedding-3-small';
export const OPENAI_EMBEDDINGS_DIMENSIONS = 1536;
export const OPENAI_EMBEDDINGS_ENCODING_FORMAT = 'float';

export const OPENAI_ENVIRONMENT_VARIABLES = {
  API_KEY: 'OPENAI_API_KEY',
} as const;

export const OPENAI_EMBEDDINGS_ERROR_MESSAGES = {
  MISSING_API_KEY: `Missing ${OPENAI_ENVIRONMENT_VARIABLES.API_KEY} environment variable`,
  INVALID_TEXT_INPUT: 'Embeddings input text must not be empty',
  INVALID_TEXTS_INPUT:
    'Embeddings input texts must contain at least one non-empty text',
  INVALID_RESPONSE: 'OpenAI embeddings provider returned an invalid response',
} as const;

export const EMBEDDINGS_MODULE_ERROR_MESSAGES = {
  MULTIPLE_REGISTRATIONS:
    'EmbeddingsModule.forRoot() can only be called once. Import it only in AppModule.',
} as const;

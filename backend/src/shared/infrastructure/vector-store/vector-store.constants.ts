export const VECTOR_STORE_PROVIDER_TOKEN_DESCRIPTION = 'VECTOR_STORE_PROVIDER';

export const VECTOR_STORE_PROVIDER = Symbol(
  VECTOR_STORE_PROVIDER_TOKEN_DESCRIPTION,
);

export const AWS_S3_VECTORS_ENVIRONMENT_VARIABLES = {
  ACCESS_KEY_ID: 'AWS_ACCESS_KEY_ID',
  SECRET_ACCESS_KEY: 'AWS_SECRET_ACCESS_KEY',
  REGION: 'AWS_REGION',
  VECTOR_BUCKET_NAME: 'S3_VECTOR_BUCKET_NAME',
  INDEX_NAME: 'S3_VECTOR_INDEX_NAME',
} as const;

export const AWS_S3_VECTORS_LIMITS = {
  PUT_BATCH_MAX: 500,
  QUERY_TOP_K_DEFAULT: 10,
  QUERY_TOP_K_MIN: 1,
  QUERY_TOP_K_MAX: 100,
} as const;

export const AWS_S3_VECTORS_DEFAULTS = {
  RETURN_DISTANCE: true,
  RETURN_METADATA: true,
} as const;

export const AWS_S3_VECTORS_DATA_FIELDS = {
  FLOAT32: 'float32',
} as const;

export const AWS_S3_VECTORS_DISTANCE_METRICS = {
  COSINE: 'cosine',
  EUCLIDEAN: 'euclidean',
} as const;

export const AWS_S3_VECTORS_ERROR_MESSAGES = {
  missingEnvironmentVariable: (variableName: string): string =>
    `Missing ${variableName} environment variable`,
  INVALID_PUT_VECTORS_INPUT:
    'Vector store input must contain at least one vector',
  INVALID_VECTOR_KEY: 'Vector store item key must not be empty',
  INVALID_VECTOR_VALUES:
    'Vector store vectors must contain at least one finite numeric value',
  INVALID_QUERY_TOP_K:
    'Vector store query topK must be an integer between 1 and 100',
  INVALID_QUERY_RESPONSE: 'AWS S3 Vectors returned an invalid query response',
  INVALID_QUERY_VECTOR_KEY:
    'AWS S3 Vectors returned a query result without a key',
  UNEXPECTED_UPSTREAM_ERROR: 'Unexpected AWS S3 Vectors upstream error',
} as const;

export const VECTOR_STORE_MODULE_ERROR_MESSAGES = {
  MULTIPLE_REGISTRATIONS:
    'VectorStoreModule.forRoot() can only be called once. Import it only in AppModule.',
} as const;

import { InternalServerErrorException } from '@nestjs/common';
import type { S3VectorsClientConfig } from '@aws-sdk/client-s3vectors';
import {
  AWS_S3_VECTORS_ENVIRONMENT_VARIABLES,
  AWS_S3_VECTORS_ERROR_MESSAGES,
} from '../vector-store.constants';

export interface AwsS3VectorsRuntimeConfiguration {
  clientConfiguration: S3VectorsClientConfig;
  vectorBucketName: string;
  indexName: string;
}

export function getAwsS3VectorsRuntimeConfiguration(): AwsS3VectorsRuntimeConfiguration {
  const accessKeyId = getRequiredEnvironmentVariable(
    AWS_S3_VECTORS_ENVIRONMENT_VARIABLES.ACCESS_KEY_ID,
  );
  const secretAccessKey = getRequiredEnvironmentVariable(
    AWS_S3_VECTORS_ENVIRONMENT_VARIABLES.SECRET_ACCESS_KEY,
  );
  const region = getRequiredEnvironmentVariable(
    AWS_S3_VECTORS_ENVIRONMENT_VARIABLES.REGION,
  );
  const vectorBucketName = getRequiredEnvironmentVariable(
    AWS_S3_VECTORS_ENVIRONMENT_VARIABLES.VECTOR_BUCKET_NAME,
  );
  const indexName = getRequiredEnvironmentVariable(
    AWS_S3_VECTORS_ENVIRONMENT_VARIABLES.INDEX_NAME,
  );

  return {
    clientConfiguration: {
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    },
    vectorBucketName,
    indexName,
  };
}

function getRequiredEnvironmentVariable(variableName: string): string {
  const value = process.env[variableName];

  if (!value) {
    throw new InternalServerErrorException(
      AWS_S3_VECTORS_ERROR_MESSAGES.missingEnvironmentVariable(variableName),
    );
  }

  return value;
}

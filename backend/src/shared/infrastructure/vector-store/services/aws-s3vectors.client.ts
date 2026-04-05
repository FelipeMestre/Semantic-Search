import { BadGatewayException, Injectable } from '@nestjs/common';
import {
  PutVectorsCommand,
  QueryVectorsCommand,
  S3VectorsClient,
} from '@aws-sdk/client-s3vectors';
import type {
  PutInputVector,
  QueryVectorsCommandInput,
  QueryVectorsCommandOutput,
} from '@aws-sdk/client-s3vectors';
import { getAwsS3VectorsRuntimeConfiguration } from '../authentication/aws-s3vectors.auth';
import {
  AWS_S3_VECTORS_DATA_FIELDS,
  AWS_S3_VECTORS_ERROR_MESSAGES,
} from '../vector-store.constants';

export interface AwsS3VectorsQueryRequest {
  vector: number[];
  topK: number;
  filter?: Record<string, unknown>;
  returnDistance: boolean;
  returnMetadata: boolean;
}

@Injectable()
export class AwsS3VectorsClient {
  private readonly runtimeConfiguration = getAwsS3VectorsRuntimeConfiguration();

  private readonly s3VectorsClient = new S3VectorsClient(
    this.runtimeConfiguration.clientConfiguration,
  );

  async putVectors(vectors: PutInputVector[]): Promise<void> {
    try {
      await this.s3VectorsClient.send(
        new PutVectorsCommand({
          vectorBucketName: this.runtimeConfiguration.vectorBucketName,
          indexName: this.runtimeConfiguration.indexName,
          vectors,
        }),
      );
    } catch (error) {
      throw new BadGatewayException(this.buildErrorMessage(error));
    }
  }

  async queryVectors(
    request: AwsS3VectorsQueryRequest,
  ): Promise<QueryVectorsCommandOutput> {
    try {
      return await this.s3VectorsClient.send(
        new QueryVectorsCommand({
          vectorBucketName: this.runtimeConfiguration.vectorBucketName,
          indexName: this.runtimeConfiguration.indexName,
          topK: request.topK,
          queryVector: {
            [AWS_S3_VECTORS_DATA_FIELDS.FLOAT32]: request.vector,
          },
          filter: request.filter as QueryVectorsCommandInput['filter'],
          returnDistance: request.returnDistance,
          returnMetadata: request.returnMetadata,
        }),
      );
    } catch (error) {
      throw new BadGatewayException(this.buildErrorMessage(error));
    }
  }

  private buildErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }

    return AWS_S3_VECTORS_ERROR_MESSAGES.UNEXPECTED_UPSTREAM_ERROR;
  }
}

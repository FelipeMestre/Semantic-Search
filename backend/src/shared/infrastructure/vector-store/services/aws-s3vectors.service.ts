import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { PutInputVector } from '@aws-sdk/client-s3vectors';
import type { InfrastructureLoggerContract } from '../../logging/contracts/infrastructure-logger.contract';
import {
  INFRASTRUCTURE_LOGGER,
  LOGGING_MODULE_NAMES,
  LOGGING_OPERATIONS,
  LOGGING_STATUSES,
} from '../../logging/logging.constants';
import {
  AWS_S3_VECTORS_DATA_FIELDS,
  AWS_S3_VECTORS_DEFAULTS,
  AWS_S3_VECTORS_DISTANCE_METRICS,
  AWS_S3_VECTORS_ERROR_MESSAGES,
  AWS_S3_VECTORS_LIMITS,
} from '../vector-store.constants';
import type { PutVectorsInput } from '../contracts/put-vectors.contract';
import type {
  QueriedVectorItem,
  QueryByVectorInput,
  QueryByVectorResult,
} from '../contracts/query-vectors.contract';
import type { VectorStoreProviderContract } from '../contracts/vector-store-provider.contract';
import { AwsS3VectorsClient } from './aws-s3vectors.client';

@Injectable()
export class AwsS3VectorsService implements VectorStoreProviderContract {
  constructor(
    private readonly awsS3VectorsClient: AwsS3VectorsClient,
    @Inject(INFRASTRUCTURE_LOGGER)
    private readonly infrastructureLogger: InfrastructureLoggerContract,
  ) {}

  async putVectors(input: PutVectorsInput): Promise<void> {
    this.validatePutVectorsInput(input);

    this.infrastructureLogger.info({
      module: LOGGING_MODULE_NAMES.VECTOR_STORE,
      operation: LOGGING_OPERATIONS.PUT_VECTORS,
      entity: 'vector',
      status: LOGGING_STATUSES.STARTED,
      count: input.vectors.length,
      metadata: {
        keys: input.vectors.map((vector) => vector.key),
      },
      message: 'Starting vector-store put operation.',
    });

    try {
      for (
        let startIndex = 0;
        startIndex < input.vectors.length;
        startIndex += AWS_S3_VECTORS_LIMITS.PUT_BATCH_MAX
      ) {
        const vectorsBatch = input.vectors.slice(
          startIndex,
          startIndex + AWS_S3_VECTORS_LIMITS.PUT_BATCH_MAX,
        );
        const batchDiagnostics = vectorsBatch.map((vectorItem) =>
          this.buildVectorInsertDiagnostic(vectorItem),
        );
        const invalidMetadataCandidates = batchDiagnostics.filter(
          (diagnostic) => diagnostic.emptyArrayMetadataFields.length > 0,
        );

        this.infrastructureLogger.info({
          module: LOGGING_MODULE_NAMES.VECTOR_STORE,
          operation: LOGGING_OPERATIONS.PUT_VECTORS,
          entity: 'vector',
          status: LOGGING_STATUSES.STARTED,
          count: vectorsBatch.length,
          metadata: {
            batchStartIndex: startIndex,
            batchDiagnostics,
          },
          message: 'Preparing vector batch payload for S3 Vectors.',
        });

        if (invalidMetadataCandidates.length > 0) {
          this.infrastructureLogger.warn({
            module: LOGGING_MODULE_NAMES.VECTOR_STORE,
            operation: LOGGING_OPERATIONS.PUT_VECTORS,
            entity: 'vector',
            status: LOGGING_STATUSES.FAILED,
            count: invalidMetadataCandidates.length,
            metadata: {
              batchStartIndex: startIndex,
              invalidMetadataCandidates,
            },
            message:
              'Detected vectors with empty-array metadata before sending to S3 Vectors.',
          });
        }

        await this.awsS3VectorsClient.putVectors(
          vectorsBatch.map((vectorItem) => this.mapPutVectorItem(vectorItem)),
        );

        this.infrastructureLogger.info({
          module: LOGGING_MODULE_NAMES.VECTOR_STORE,
          operation: LOGGING_OPERATIONS.PUT_VECTORS,
          entity: 'vector',
          status: LOGGING_STATUSES.SUCCEEDED,
          count: vectorsBatch.length,
          metadata: {
            batchStartIndex: startIndex,
            keys: vectorsBatch.map((vector) => vector.key),
          },
          message: 'Persisted vector batch in S3 Vectors.',
        });
      }
    } catch (error) {
      const batchDiagnostics = input.vectors.map((vectorItem) =>
        this.buildVectorInsertDiagnostic(vectorItem),
      );

      this.infrastructureLogger.error(
        {
          module: LOGGING_MODULE_NAMES.VECTOR_STORE,
          operation: LOGGING_OPERATIONS.PUT_VECTORS,
          entity: 'vector',
          status: LOGGING_STATUSES.FAILED,
          count: input.vectors.length,
          metadata: {
            keys: input.vectors.map((vector) => vector.key),
            batchDiagnostics,
            invalidMetadataCandidates: batchDiagnostics.filter(
              (diagnostic) => diagnostic.emptyArrayMetadataFields.length > 0,
            ),
            explicitErrorMessage:
              error instanceof Error ? error.message : String(error),
          },
          message: 'Failed to persist vectors in S3 Vectors.',
        },
        error,
      );

      throw error;
    }
  }

  async queryByVector(input: QueryByVectorInput): Promise<QueryByVectorResult> {
    this.validateVector(input.vector);
    this.validateTopK(input.topK);

    const topK = input.topK ?? AWS_S3_VECTORS_LIMITS.QUERY_TOP_K_DEFAULT;
    const returnDistance =
      input.returnDistance ?? AWS_S3_VECTORS_DEFAULTS.RETURN_DISTANCE;
    const returnMetadata =
      input.returnMetadata ?? AWS_S3_VECTORS_DEFAULTS.RETURN_METADATA;

    this.infrastructureLogger.info({
      module: LOGGING_MODULE_NAMES.VECTOR_STORE,
      operation: LOGGING_OPERATIONS.QUERY_VECTORS,
      entity: 'vector',
      status: LOGGING_STATUSES.STARTED,
      metadata: {
        vectorLength: input.vector.length,
        topK,
        filter: input.filter,
        returnDistance,
        returnMetadata,
      },
      message: 'Starting vector-store query operation.',
    });

    try {
      const response = await this.awsS3VectorsClient.queryVectors({
        vector: input.vector,
        topK,
        filter: input.filter,
        returnDistance,
        returnMetadata,
      });

      if (!response.distanceMetric || !response.vectors) {
        throw new BadGatewayException(
          AWS_S3_VECTORS_ERROR_MESSAGES.INVALID_QUERY_RESPONSE,
        );
      }

      const result = {
        distanceMetric: this.mapDistanceMetric(response.distanceMetric),
        vectors: response.vectors.map((vector) =>
          this.mapQueriedVectorItem(vector),
        ),
      };

      this.infrastructureLogger.info({
        module: LOGGING_MODULE_NAMES.VECTOR_STORE,
        operation: LOGGING_OPERATIONS.QUERY_VECTORS,
        entity: 'vector',
        status: LOGGING_STATUSES.SUCCEEDED,
        count: result.vectors.length,
        metadata: {
          distanceMetric: result.distanceMetric,
          returnedKeys: result.vectors.map((vector) => vector.key),
          vectors: result.vectors,
        },
        message: 'Completed vector-store query operation.',
      });

      return result;
    } catch (error) {
      this.infrastructureLogger.error(
        {
          module: LOGGING_MODULE_NAMES.VECTOR_STORE,
          operation: LOGGING_OPERATIONS.QUERY_VECTORS,
          entity: 'vector',
          status: LOGGING_STATUSES.FAILED,
          metadata: {
            vectorLength: input.vector.length,
            topK,
            filter: input.filter,
            returnDistance,
            returnMetadata,
          },
          message: 'Failed vector-store query operation.',
        },
        error,
      );

      throw error;
    }
  }

  private validatePutVectorsInput(input: PutVectorsInput): void {
    if (input.vectors.length === 0) {
      throw new BadRequestException(
        AWS_S3_VECTORS_ERROR_MESSAGES.INVALID_PUT_VECTORS_INPUT,
      );
    }

    input.vectors.forEach((vectorItem) => {
      if (vectorItem.key.trim().length === 0) {
        throw new BadRequestException(
          AWS_S3_VECTORS_ERROR_MESSAGES.INVALID_VECTOR_KEY,
        );
      }

      this.validateVector(vectorItem.vector);
    });
  }

  private validateTopK(topK?: number): void {
    if (
      topK === undefined ||
      (Number.isInteger(topK) &&
        topK >= AWS_S3_VECTORS_LIMITS.QUERY_TOP_K_MIN &&
        topK <= AWS_S3_VECTORS_LIMITS.QUERY_TOP_K_MAX)
    ) {
      return;
    }

    throw new BadRequestException(
      AWS_S3_VECTORS_ERROR_MESSAGES.INVALID_QUERY_TOP_K,
    );
  }

  private validateVector(vector: number[]): void {
    if (
      vector.length === 0 ||
      vector.some((value) => !Number.isFinite(value))
    ) {
      throw new BadRequestException(
        AWS_S3_VECTORS_ERROR_MESSAGES.INVALID_VECTOR_VALUES,
      );
    }
  }

  private mapPutVectorItem(
    input: PutVectorsInput['vectors'][number],
  ): PutInputVector {
    return {
      key: input.key,
      data: {
        [AWS_S3_VECTORS_DATA_FIELDS.FLOAT32]: input.vector,
      },
      metadata: input.metadata,
    };
  }

  private buildVectorInsertDiagnostic(
    vectorItem: PutVectorsInput['vectors'][number],
  ): {
    key: string;
    vectorLength: number;
    metadata: PutVectorsInput['vectors'][number]['metadata'];
    metadataKeys: string[];
    emptyArrayMetadataFields: string[];
  } {
    const metadata = vectorItem.metadata;
    const metadataEntries = metadata ? Object.entries(metadata) : [];

    return {
      key: vectorItem.key,
      vectorLength: vectorItem.vector.length,
      metadata,
      metadataKeys: metadataEntries.map(([field]) => field),
      emptyArrayMetadataFields: metadataEntries
        .filter(([, value]) => Array.isArray(value) && value.length === 0)
        .map(([field]) => field),
    };
  }

  private mapDistanceMetric(
    distanceMetric: string,
  ): QueryByVectorResult['distanceMetric'] {
    if (distanceMetric === AWS_S3_VECTORS_DISTANCE_METRICS.COSINE) {
      return AWS_S3_VECTORS_DISTANCE_METRICS.COSINE;
    }

    if (distanceMetric === AWS_S3_VECTORS_DISTANCE_METRICS.EUCLIDEAN) {
      return AWS_S3_VECTORS_DISTANCE_METRICS.EUCLIDEAN;
    }

    throw new BadGatewayException(
      AWS_S3_VECTORS_ERROR_MESSAGES.INVALID_QUERY_RESPONSE,
    );
  }

  private mapQueriedVectorItem(vector: {
    key?: string;
    distance?: number;
    metadata?: unknown;
  }): QueriedVectorItem {
    if (!vector.key) {
      throw new BadGatewayException(
        AWS_S3_VECTORS_ERROR_MESSAGES.INVALID_QUERY_VECTOR_KEY,
      );
    }

    return {
      key: vector.key,
      distance: vector.distance,
      metadata: this.mapMetadata(vector.metadata),
    };
  }

  private mapMetadata(metadata: unknown): Record<string, unknown> | undefined {
    if (
      metadata !== undefined &&
      metadata !== null &&
      typeof metadata === 'object' &&
      !Array.isArray(metadata)
    ) {
      return metadata as Record<string, unknown>;
    }

    if (metadata === undefined) {
      return undefined;
    }

    throw new BadGatewayException(
      AWS_S3_VECTORS_ERROR_MESSAGES.INVALID_QUERY_RESPONSE,
    );
  }
}

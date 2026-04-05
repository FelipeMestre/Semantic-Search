import { DynamicModule, Global, Module } from '@nestjs/common';
import {
  VECTOR_STORE_MODULE_ERROR_MESSAGES,
  VECTOR_STORE_PROVIDER,
} from './vector-store.constants';
import { AwsS3VectorsClient } from './services/aws-s3vectors.client';
import { AwsS3VectorsService } from './services/aws-s3vectors.service';

const VECTOR_STORE_MODULE_PROVIDERS = [
  AwsS3VectorsClient,
  AwsS3VectorsService,
  {
    provide: VECTOR_STORE_PROVIDER,
    useExisting: AwsS3VectorsService,
  },
] as const;

@Global()
@Module({})
export class VectorStoreModule {
  private static isRegistered = false;

  static forRoot(): DynamicModule {
    if (VectorStoreModule.isRegistered) {
      throw new Error(
        VECTOR_STORE_MODULE_ERROR_MESSAGES.MULTIPLE_REGISTRATIONS,
      );
    }

    VectorStoreModule.isRegistered = true;

    return {
      module: VectorStoreModule,
      global: true,
      providers: [...VECTOR_STORE_MODULE_PROVIDERS],
      exports: [VECTOR_STORE_PROVIDER],
    };
  }
}

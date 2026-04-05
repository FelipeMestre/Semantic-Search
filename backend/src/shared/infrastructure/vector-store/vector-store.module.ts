import { Module } from '@nestjs/common';
import { VECTOR_STORE_PROVIDER } from './vector-store.constants';
import { AwsS3VectorsClient } from './services/aws-s3vectors.client';
import { AwsS3VectorsService } from './services/aws-s3vectors.service';

@Module({
  providers: [
    AwsS3VectorsClient,
    AwsS3VectorsService,
    {
      provide: VECTOR_STORE_PROVIDER,
      useExisting: AwsS3VectorsService,
    },
  ],
  exports: [VECTOR_STORE_PROVIDER],
})
export class VectorStoreModule {}

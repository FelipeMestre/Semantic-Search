import { Module } from '@nestjs/common';
import { EMBEDDINGS_PROVIDER } from './embeddings.constants';
import { OpenAiEmbeddingsClient } from './providers/openai/openai-embeddings.client';
import { OpenAiEmbeddingsService } from './providers/openai/openai-embeddings.service';

@Module({
  providers: [
    OpenAiEmbeddingsClient,
    OpenAiEmbeddingsService,
    {
      provide: EMBEDDINGS_PROVIDER,
      useExisting: OpenAiEmbeddingsService,
    },
  ],
  exports: [EMBEDDINGS_PROVIDER],
})
export class EmbeddingsModule {}

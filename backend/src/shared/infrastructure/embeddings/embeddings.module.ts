import { DynamicModule, Global, Module } from '@nestjs/common';
import {
  EMBEDDINGS_MODULE_ERROR_MESSAGES,
  EMBEDDINGS_PROVIDER,
} from './embeddings.constants';
import { OpenAiEmbeddingsClient } from './providers/openai/openai-embeddings.client';
import { OpenAiEmbeddingsService } from './providers/openai/openai-embeddings.service';

const EMBEDDINGS_MODULE_PROVIDERS = [
  OpenAiEmbeddingsClient,
  OpenAiEmbeddingsService,
  {
    provide: EMBEDDINGS_PROVIDER,
    useExisting: OpenAiEmbeddingsService,
  },
] as const;

@Global()
@Module({})
export class EmbeddingsModule {
  private static isRegistered = false;

  static forRoot(): DynamicModule {
    if (EmbeddingsModule.isRegistered) {
      throw new Error(EMBEDDINGS_MODULE_ERROR_MESSAGES.MULTIPLE_REGISTRATIONS);
    }

    EmbeddingsModule.isRegistered = true;

    return {
      module: EmbeddingsModule,
      global: true,
      providers: [...EMBEDDINGS_MODULE_PROVIDERS],
      exports: [EMBEDDINGS_PROVIDER],
    };
  }
}

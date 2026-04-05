import { InternalServerErrorException } from '@nestjs/common';
import type OpenAI from 'openai';
import {
  OPENAI_EMBEDDINGS_ERROR_MESSAGES,
  OPENAI_ENVIRONMENT_VARIABLES,
} from '../../embeddings.constants';

export function getOpenAiEmbeddingsClientOptions(): ConstructorParameters<
  typeof OpenAI
>[0] {
  const apiKey = process.env[OPENAI_ENVIRONMENT_VARIABLES.API_KEY];

  if (!apiKey) {
    throw new InternalServerErrorException(
      OPENAI_EMBEDDINGS_ERROR_MESSAGES.MISSING_API_KEY,
    );
  }

  return {
    apiKey,
  };
}

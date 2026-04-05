import { BadGatewayException, Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import {
  OPENAI_EMBEDDINGS_DIMENSIONS,
  OPENAI_EMBEDDINGS_ENCODING_FORMAT,
  OPENAI_EMBEDDINGS_ERROR_MESSAGES,
  OPENAI_EMBEDDINGS_MODEL,
} from '../../embeddings.constants';
import { getOpenAiEmbeddingsClientOptions } from './openai-embeddings.auth';
import type { OpenAiEmbeddingsResponse } from './contracts/openai-embeddings-response.contract';

@Injectable()
export class OpenAiEmbeddingsClient {
  private readonly openAiClient = new OpenAI(
    getOpenAiEmbeddingsClientOptions(),
  );

  async createEmbedding(input: string): Promise<OpenAiEmbeddingsResponse> {
    return this.createEmbeddings([input]);
  }

  async createEmbeddings(inputs: string[]): Promise<OpenAiEmbeddingsResponse> {
    try {
      const response = await this.openAiClient.embeddings.create({
        model: OPENAI_EMBEDDINGS_MODEL,
        input: inputs,
        dimensions: OPENAI_EMBEDDINGS_DIMENSIONS,
        encoding_format: OPENAI_EMBEDDINGS_ENCODING_FORMAT,
      });

      return response as OpenAiEmbeddingsResponse;
    } catch (error) {
      throw new BadGatewayException(this.buildErrorMessage(error));
    }
  }

  private buildErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }

    return OPENAI_EMBEDDINGS_ERROR_MESSAGES.INVALID_RESPONSE;
  }
}

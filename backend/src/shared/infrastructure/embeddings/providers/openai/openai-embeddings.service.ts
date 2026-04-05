import { BadRequestException, Injectable } from '@nestjs/common';
import {
  OPENAI_EMBEDDINGS_DIMENSIONS,
  OPENAI_EMBEDDINGS_ERROR_MESSAGES,
} from '../../embeddings.constants';
import type {
  EmbeddingsProviderContract,
  TextEmbeddingResult,
  TextEmbeddingsResult,
  TextEmbeddingsUsage,
} from '../../contracts/embeddings-provider.contract';
import { OpenAiEmbeddingsClient } from './openai-embeddings.client';
import type { OpenAiEmbeddingsResponse } from './contracts/openai-embeddings-response.contract';

@Injectable()
export class OpenAiEmbeddingsService implements EmbeddingsProviderContract {
  constructor(
    private readonly openAiEmbeddingsClient: OpenAiEmbeddingsClient,
  ) {}

  async embedText(input: string): Promise<TextEmbeddingResult> {
    const [result] = (await this.embedTexts([input])).results;

    return result;
  }

  async embedTexts(inputs: string[]): Promise<TextEmbeddingsResult> {
    const normalizedInputs = this.normalizeInputs(inputs);
    const response =
      await this.openAiEmbeddingsClient.createEmbeddings(normalizedInputs);

    return {
      results: normalizedInputs.map((input, index) => {
        const vector = response.data[index]?.embedding;

        if (!vector) {
          throw new BadRequestException(
            OPENAI_EMBEDDINGS_ERROR_MESSAGES.INVALID_RESPONSE,
          );
        }

        return {
          input,
          vector,
          model: response.model,
          dimensions: vector.length,
        };
      }),
      model: response.model,
      dimensions: this.getDimensions(response),
      usage: this.mapUsage(response),
    };
  }

  private normalizeInputs(inputs: string[]): string[] {
    const normalizedInputs = inputs
      .map((input) => input.trim())
      .filter((input) => input.length > 0);

    if (normalizedInputs.length === 0) {
      throw new BadRequestException(
        OPENAI_EMBEDDINGS_ERROR_MESSAGES.INVALID_TEXTS_INPUT,
      );
    }

    return normalizedInputs;
  }

  private getDimensions(response: OpenAiEmbeddingsResponse): number {
    return response.data[0]?.embedding.length ?? OPENAI_EMBEDDINGS_DIMENSIONS;
  }

  private mapUsage(
    response: OpenAiEmbeddingsResponse,
  ): TextEmbeddingsUsage | undefined {
    if (!response.usage) {
      return undefined;
    }

    return {
      promptTokens: response.usage.prompt_tokens,
      totalTokens: response.usage.total_tokens,
    };
  }
}

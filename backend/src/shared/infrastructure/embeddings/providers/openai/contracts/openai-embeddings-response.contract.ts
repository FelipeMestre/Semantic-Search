export interface OpenAiEmbeddingResponseItem {
  index: number;
  embedding: number[];
}

export interface OpenAiEmbeddingsUsageResponse {
  prompt_tokens: number;
  total_tokens: number;
}

export interface OpenAiEmbeddingsResponse {
  model: string;
  data: OpenAiEmbeddingResponseItem[];
  usage?: OpenAiEmbeddingsUsageResponse;
}

export interface TextEmbeddingResult {
  input: string;
  vector: number[];
  model: string;
  dimensions: number;
}

export interface TextEmbeddingsUsage {
  promptTokens: number;
  totalTokens: number;
}

export interface TextEmbeddingsResult {
  results: TextEmbeddingResult[];
  model: string;
  dimensions: number;
  usage?: TextEmbeddingsUsage;
}

export interface EmbeddingsProviderContract {
  embedText(input: string): Promise<TextEmbeddingResult>;
  embedTexts(inputs: string[]): Promise<TextEmbeddingsResult>;
}

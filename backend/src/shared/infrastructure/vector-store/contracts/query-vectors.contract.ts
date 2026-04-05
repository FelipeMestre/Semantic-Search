export interface QueryByVectorInput {
  vector: number[];
  topK?: number;
  filter?: Record<string, unknown>;
  returnDistance?: boolean;
  returnMetadata?: boolean;
}

export interface QueriedVectorItem {
  key: string;
  distance?: number;
  metadata?: Record<string, unknown>;
}

export interface QueryByVectorResult {
  distanceMetric: 'cosine' | 'euclidean';
  vectors: QueriedVectorItem[];
}

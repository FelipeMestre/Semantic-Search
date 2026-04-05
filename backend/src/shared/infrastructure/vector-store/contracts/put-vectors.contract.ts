export type VectorStoreMetadataPrimitive = string | number | boolean;

export type VectorStoreMetadataValue =
  | VectorStoreMetadataPrimitive
  | VectorStoreMetadataPrimitive[];

export type VectorStoreMetadata = Record<string, VectorStoreMetadataValue>;

export interface PutVectorItem {
  key: string;
  vector: number[];
  metadata?: VectorStoreMetadata;
}

export interface PutVectorsInput {
  vectors: PutVectorItem[];
}

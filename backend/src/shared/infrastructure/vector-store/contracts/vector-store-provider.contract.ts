import type { PutVectorsInput } from './put-vectors.contract';
import type {
  QueryByVectorInput,
  QueryByVectorResult,
} from './query-vectors.contract';

export interface VectorStoreProviderContract {
  putVectors(input: PutVectorsInput): Promise<void>;
  queryByVector(input: QueryByVectorInput): Promise<QueryByVectorResult>;
}

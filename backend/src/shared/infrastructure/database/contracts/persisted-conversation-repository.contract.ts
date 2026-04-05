import type { Repository } from './repository.contract';

export interface PersistedConversation {
  id?: string;
  title: string | null;
  status: string;
  prompt: string | null;
  filters: Record<string, unknown>;
  refinements: string[];
  resultSnapshot: unknown | null;
  userId: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PersistedConversationRepositoryContract
  extends Repository<PersistedConversation> {
  findByUserId(userId: string): Promise<PersistedConversation[]>;
  findAllOrderedByDate(
    limit?: number,
    offset?: number,
  ): Promise<PersistedConversation[]>;
  countAll(): Promise<number>;
}

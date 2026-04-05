import type { Repository } from './repository.contract';

export interface PersistedAuthor {
  id?: string;
  name: string;
  normalizedName: string;
}

export interface PersistedAuthorRepositoryContract extends Repository<PersistedAuthor> {
  findByNormalizedName(normalizedName: string): Promise<PersistedAuthor | null>;
  findByNormalizedNames(normalizedNames: string[]): Promise<PersistedAuthor[]>;
}

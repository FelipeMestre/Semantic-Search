import type { Repository } from './repository.contract';

export interface PersistedOutletType {
  id?: string;
  slug: string;
  displayName: string;
}

export interface PersistedOutletTypeRepositoryContract extends Repository<PersistedOutletType> {
  findBySlug(slug: string): Promise<PersistedOutletType | null>;
  findBySlugs(slugs: string[]): Promise<PersistedOutletType[]>;
  listAll(): Promise<PersistedOutletType[]>;
}

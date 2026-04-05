import type { Repository } from './repository.contract';

export interface PersistedMediaOutlet {
  id?: string;
  name: string;
  normalizedName: string;
}

export interface PersistedMediaOutletRepositoryContract extends Repository<PersistedMediaOutlet> {
  findByNormalizedName(
    normalizedName: string,
  ): Promise<PersistedMediaOutlet | null>;
  findByNormalizedNames(
    normalizedNames: string[],
  ): Promise<PersistedMediaOutlet[]>;
}

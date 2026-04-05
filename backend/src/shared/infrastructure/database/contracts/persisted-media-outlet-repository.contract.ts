import type { Repository } from './repository.contract';
import type { PersistedCountry } from './persisted-country-repository.contract';
import type { PersistedOutletType } from './persisted-outlet-type-repository.contract';

export interface PersistedMediaOutlet {
  id?: string;
  name: string;
  normalizedName: string;
  homepageUrl?: string | null;
  normalizedDomain?: string | null;
  country?: PersistedCountry | null;
  outletTypes?: PersistedOutletType[];
}

export interface PersistedMediaOutletRepositoryContract extends Repository<PersistedMediaOutlet> {
  findByNormalizedName(
    normalizedName: string,
  ): Promise<PersistedMediaOutlet | null>;
  findByNormalizedNames(
    normalizedNames: string[],
  ): Promise<PersistedMediaOutlet[]>;
  findByNormalizedDomain(
    normalizedDomain: string,
  ): Promise<PersistedMediaOutlet | null>;
  findByNormalizedDomains(
    normalizedDomains: string[],
  ): Promise<PersistedMediaOutlet[]>;
}

import type { Repository } from './repository.contract';
import type { PersistedMediaOutlet } from './persisted-media-outlet-repository.contract';

export interface PersistedMediaOutletSource {
  id?: string;
  providerName: string;
  providerSourceId: string;
  name: string;
  normalizedName: string;
  description?: string | null;
  url: string;
  normalizedDomain: string;
  language: string;
  rawCategory: string;
  countryCode?: string | null;
  mediaOutlet: PersistedMediaOutlet;
}

export interface PersistedMediaOutletSourceRepositoryContract extends Repository<PersistedMediaOutletSource> {
  listNormalizedDomains(): Promise<string[]>;
  findByProviderNameAndSourceId(
    providerName: string,
    providerSourceId: string,
  ): Promise<PersistedMediaOutletSource | null>;
  findByProviderNameAndSourceIds(
    providerName: string,
    providerSourceIds: string[],
  ): Promise<PersistedMediaOutletSource[]>;
  findByMediaOutletIds(
    mediaOutletIds: string[],
  ): Promise<PersistedMediaOutletSource[]>;
}

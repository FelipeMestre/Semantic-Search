import type { Repository } from './repository.contract';
import type { PersistedMediaOutlet } from './persisted-media-outlet-repository.contract';

export interface PersistedMediaOutletSynonym {
  id?: string;
  synonym: string;
  normalizedSynonym: string;
  mediaOutlet: PersistedMediaOutlet;
}

export interface PersistedMediaOutletSynonymRepositoryContract extends Repository<PersistedMediaOutletSynonym> {
  findByNormalizedSynonym(
    normalizedSynonym: string,
  ): Promise<PersistedMediaOutletSynonym | null>;
  findByNormalizedSynonyms(
    normalizedSynonyms: string[],
  ): Promise<PersistedMediaOutletSynonym[]>;
}

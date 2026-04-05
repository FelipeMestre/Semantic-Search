import type { Repository } from './repository.contract';
import type { PersistedMediaOutlet } from './persisted-media-outlet-repository.contract';
import type { PersistedOutletType } from './persisted-outlet-type-repository.contract';

export interface PersistedMediaOutletOutletType {
  id?: string;
  mediaOutlet: PersistedMediaOutlet;
  outletType: PersistedOutletType;
}

export interface PersistedMediaOutletOutletTypeRepositoryContract extends Repository<PersistedMediaOutletOutletType> {
  findByMediaOutletId(
    mediaOutletId: string,
  ): Promise<PersistedMediaOutletOutletType[]>;
  findByMediaOutletIds(
    mediaOutletIds: string[],
  ): Promise<PersistedMediaOutletOutletType[]>;
  findByMediaOutletIdAndOutletTypeId(
    mediaOutletId: string,
    outletTypeId: string,
  ): Promise<PersistedMediaOutletOutletType | null>;
}

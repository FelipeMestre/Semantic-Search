import type { Repository } from './repository.contract';

export interface PersistedCountry {
  id?: string;
  code: string;
  name: string;
}

export interface PersistedCountryRepositoryContract extends Repository<PersistedCountry> {
  findByCode(code: string): Promise<PersistedCountry | null>;
  findByCodes(codes: string[]): Promise<PersistedCountry[]>;
  listAll(): Promise<PersistedCountry[]>;
}

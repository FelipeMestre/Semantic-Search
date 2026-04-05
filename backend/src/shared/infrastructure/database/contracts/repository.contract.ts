export interface Repository<T, TId = string> {
  findById(id: TId): Promise<T | null>;
  save(entity: T): Promise<T>;
  saveMany(entities: T[]): Promise<T[]>;
  deleteById(id: TId): Promise<void>;
}

export interface DatabaseUnitOfWorkContract {
  execute<T>(work: () => Promise<T>): Promise<T>;
}

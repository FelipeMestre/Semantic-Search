import { Injectable } from '@nestjs/common';
import { MikroORM } from '@mikro-orm/core';
import type { DatabaseUnitOfWorkContract } from '../contracts/database-unit-of-work.contract';

@Injectable()
export class MikroOrmUnitOfWorkService implements DatabaseUnitOfWorkContract {
  constructor(private readonly orm: MikroORM) {}

  async execute<T>(work: () => Promise<T>): Promise<T> {
    return this.orm.em.transactional(async () => work());
  }
}

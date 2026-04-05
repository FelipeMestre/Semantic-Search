import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import {
  DATABASE_UNIT_OF_WORK,
  PERSISTED_ARTICLE_REPOSITORY,
} from './database.constants';
import { databaseConfig } from './database.config';
import { PersistedArticleRepository } from './repositories/persisted-article.repository';
import { MikroOrmUnitOfWorkService } from './services/mikro-orm-unit-of-work.service';

@Module({
  imports: [MikroOrmModule.forRoot(databaseConfig)],
  providers: [
    MikroOrmUnitOfWorkService,
    PersistedArticleRepository,
    {
      provide: PERSISTED_ARTICLE_REPOSITORY,
      useExisting: PersistedArticleRepository,
    },
    {
      provide: DATABASE_UNIT_OF_WORK,
      useExisting: MikroOrmUnitOfWorkService,
    },
  ],
  exports: [
    DATABASE_UNIT_OF_WORK,
    PERSISTED_ARTICLE_REPOSITORY,
    PersistedArticleRepository,
  ],
})
export class DatabaseModule {}

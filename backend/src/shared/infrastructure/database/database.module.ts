import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import {
  DATABASE_UNIT_OF_WORK,
  PERSISTED_ARTICLE_REPOSITORY,
  PERSISTED_AUTHOR_REPOSITORY,
  PERSISTED_CONVERSATION_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY,
} from './database.constants';
import { databaseConfig } from './database.config';
import { PersistedArticleRepository } from './repositories/persisted-article.repository';
import { PersistedAuthorRepository } from './repositories/persisted-author.repository';
import { PersistedMediaOutletRepository } from './repositories/persisted-media-outlet.repository';
import { PersistedMediaOutletSynonymRepository } from './repositories/persisted-media-outlet-synonym.repository';
import { PersistedConversationRepository } from './repositories/persisted-conversation.repository';
import { MikroOrmUnitOfWorkService } from './services/mikro-orm-unit-of-work.service';

@Module({
  imports: [MikroOrmModule.forRoot(databaseConfig)],
  providers: [
    MikroOrmUnitOfWorkService,
    PersistedArticleRepository,
    PersistedAuthorRepository,
    PersistedConversationRepository,
    PersistedMediaOutletRepository,
    PersistedMediaOutletSynonymRepository,
    {
      provide: PERSISTED_ARTICLE_REPOSITORY,
      useExisting: PersistedArticleRepository,
    },
    {
      provide: PERSISTED_AUTHOR_REPOSITORY,
      useExisting: PersistedAuthorRepository,
    },
    {
      provide: PERSISTED_CONVERSATION_REPOSITORY,
      useExisting: PersistedConversationRepository,
    },
    {
      provide: PERSISTED_MEDIA_OUTLET_REPOSITORY,
      useExisting: PersistedMediaOutletRepository,
    },
    {
      provide: PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY,
      useExisting: PersistedMediaOutletSynonymRepository,
    },
    {
      provide: DATABASE_UNIT_OF_WORK,
      useExisting: MikroOrmUnitOfWorkService,
    },
  ],
  exports: [
    DATABASE_UNIT_OF_WORK,
    PERSISTED_ARTICLE_REPOSITORY,
    PERSISTED_AUTHOR_REPOSITORY,
    PERSISTED_CONVERSATION_REPOSITORY,
    PERSISTED_MEDIA_OUTLET_REPOSITORY,
    PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY,
    PersistedArticleRepository,
    PersistedAuthorRepository,
    PersistedConversationRepository,
    PersistedMediaOutletRepository,
    PersistedMediaOutletSynonymRepository,
  ],
})
export class DatabaseModule {}

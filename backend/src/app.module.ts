import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ArticlesModule } from './contexts/articles/articles.module';
import { ConversationsModule } from './contexts/conversations/conversations.module';
import { MatchingModule } from './contexts/matching/matching.module';
import { SourcesModule } from './contexts/sources/sources.module';
import { DatabaseModule } from './shared/infrastructure/database/database.module';
import { EmbeddingsModule } from './shared/infrastructure/embeddings/embeddings.module';
import { LoggingModule } from './shared/infrastructure/logging/logging.module';
import { VectorStoreModule } from './shared/infrastructure/vector-store/vector-store.module';

@Module({
  imports: [
    LoggingModule.forRoot(),
    DatabaseModule,
    EmbeddingsModule.forRoot(),
    VectorStoreModule.forRoot(),
    ArticlesModule,
    ConversationsModule,
    SourcesModule,
    MatchingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

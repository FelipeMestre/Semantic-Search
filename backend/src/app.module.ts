import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ArticlesModule } from './contexts/articles/articles.module';
import { MatchingModule } from './contexts/matching/matching.module';
import { DatabaseModule } from './shared/infrastructure/database/database.module';
import { EmbeddingsModule } from './shared/infrastructure/embeddings/embeddings.module';
import { VectorStoreModule } from './shared/infrastructure/vector-store/vector-store.module';

@Module({
  imports: [
    DatabaseModule,
    EmbeddingsModule.forRoot(),
    VectorStoreModule.forRoot(),
    ArticlesModule,
    MatchingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import {
  ARTICLE_INGESTION_SERVICE,
  ARTICLE_PROVIDERS,
  FETCH_NEWS_COORDINATOR,
  INGEST_ARTICLES_REQUEST_VALIDATOR,
} from './articles.constants';
import { ArticleIngestionOrchestrator } from './application/services/article-ingestion-orchestrator.service';
import { IngestArticlesRequestValidator } from './application/services/ingest-articles-request-validator.service';
import { FetchNewsCoordinator } from './infrastructure/fetch-news-coordinator/fetch-news.coordinator';
import { NewsApiClient } from './infrastructure/providers/newsapi/newsapi.client';
import { NewsApiProvider } from './infrastructure/providers/newsapi/newsapi.provider';
import { ArticlesController } from './presentation/http/controllers/articles.controller';
import { EmbeddingsModule } from '../../shared/infrastructure/embeddings/embeddings.module';
import { VectorStoreModule } from '../../shared/infrastructure/vector-store/vector-store.module';

@Module({
  imports: [EmbeddingsModule, VectorStoreModule],
  controllers: [ArticlesController],
  providers: [
    ArticleIngestionOrchestrator,
    IngestArticlesRequestValidator,
    FetchNewsCoordinator,
    NewsApiClient,
    NewsApiProvider,
    {
      provide: ARTICLE_PROVIDERS,
      useFactory: (newsApiProvider: NewsApiProvider) => [newsApiProvider],
      inject: [NewsApiProvider],
    },
    {
      provide: FETCH_NEWS_COORDINATOR,
      useExisting: FetchNewsCoordinator,
    },
    {
      provide: ARTICLE_INGESTION_SERVICE,
      useExisting: ArticleIngestionOrchestrator,
    },
    {
      provide: INGEST_ARTICLES_REQUEST_VALIDATOR,
      useExisting: IngestArticlesRequestValidator,
    },
  ],
})
export class ArticlesModule {}

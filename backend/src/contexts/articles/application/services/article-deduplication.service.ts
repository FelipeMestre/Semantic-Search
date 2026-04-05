import { Inject, Injectable } from '@nestjs/common';
import { PERSISTED_ARTICLE_REPOSITORY } from '../../../../shared/infrastructure/database/database.constants';
import type { PersistedArticleRepositoryContract } from '../../../../shared/infrastructure/database/contracts/persisted-article-repository.contract';
import type { InfrastructureLoggerContract } from '../../../../shared/infrastructure/logging/contracts/infrastructure-logger.contract';
import {
  INFRASTRUCTURE_LOGGER,
  LOGGING_MODULE_NAMES,
  LOGGING_OPERATIONS,
  LOGGING_STATUSES,
} from '../../../../shared/infrastructure/logging/logging.constants';
import type { ArticleDeduplicationServiceContract } from '../contracts/article-deduplication-service.contract';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

@Injectable()
export class ArticleDeduplicationService
  implements ArticleDeduplicationServiceContract
{
  constructor(
    @Inject(PERSISTED_ARTICLE_REPOSITORY)
    private readonly persistedArticleRepository: PersistedArticleRepositoryContract,
    @Inject(INFRASTRUCTURE_LOGGER)
    private readonly infrastructureLogger: InfrastructureLoggerContract,
  ) {}

  async filterNewArticles(
    articles: PreparedFetchedArticleDto[],
  ): Promise<PreparedFetchedArticleDto[]> {
    const existingArticles = await this.persistedArticleRepository.findByUrls(
      articles.map((article) => article.url),
    );
    const existingUrls = new Set(
      existingArticles.map((article) => article.url),
    );

    if (existingUrls.size > 0) {
      this.infrastructureLogger.warn({
        module: LOGGING_MODULE_NAMES.ARTICLES,
        operation: LOGGING_OPERATIONS.SKIP_DUPLICATE_ARTICLES,
        entity: 'article',
        status: LOGGING_STATUSES.SKIPPED,
        count: existingUrls.size,
        metadata: {
          urls: Array.from(existingUrls),
        },
        message: 'Skipped already-persisted articles during ingest.',
      });
    }

    return articles.filter((article) => !existingUrls.has(article.url));
  }
}

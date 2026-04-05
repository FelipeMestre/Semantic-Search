import { Injectable } from '@nestjs/common';
import type { ArticlesBatchDeduplicationServiceContract } from '../contracts/articles-batch-deduplication-service.contract';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

@Injectable()
export class ArticlesBatchDeduplicationService implements ArticlesBatchDeduplicationServiceContract {
  deduplicate(
    articles: PreparedFetchedArticleDto[],
  ): PreparedFetchedArticleDto[] {
    const deduplicatedArticlesByUrl = new Map<
      string,
      PreparedFetchedArticleDto
    >();

    articles.forEach((article) => {
      if (!deduplicatedArticlesByUrl.has(article.url)) {
        deduplicatedArticlesByUrl.set(article.url, article);
      }
    });

    return Array.from(deduplicatedArticlesByUrl.values());
  }
}

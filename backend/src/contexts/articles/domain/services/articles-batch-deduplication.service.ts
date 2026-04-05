import { Injectable } from '@nestjs/common';
import type {
  ArticlesBatchDeduplicationContract,
  DeduplicatableArticle,
} from '../contracts/articles-batch-deduplication.contract';

@Injectable()
export class ArticlesBatchDeduplicationService
  implements ArticlesBatchDeduplicationContract
{
  deduplicate<T extends DeduplicatableArticle>(articles: T[]): T[] {
    const deduplicatedArticlesByUrl = new Map<string, T>();

    articles.forEach((article) => {
      if (!deduplicatedArticlesByUrl.has(article.url)) {
        deduplicatedArticlesByUrl.set(article.url, article);
      }
    });

    return Array.from(deduplicatedArticlesByUrl.values());
  }
}

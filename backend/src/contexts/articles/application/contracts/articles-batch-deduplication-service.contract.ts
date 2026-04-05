import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

export interface ArticlesBatchDeduplicationServiceContract {
  deduplicate(
    articles: PreparedFetchedArticleDto[],
  ): PreparedFetchedArticleDto[];
}

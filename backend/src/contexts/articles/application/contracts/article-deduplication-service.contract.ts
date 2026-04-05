import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

export interface ArticleDeduplicationServiceContract {
  filterNewArticles(
    articles: PreparedFetchedArticleDto[],
  ): Promise<PreparedFetchedArticleDto[]>;
}

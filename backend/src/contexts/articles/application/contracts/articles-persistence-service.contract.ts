import type { Article } from '../../domain/entities/article.entity';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

export interface ArticlesPersistenceServiceContract {
  persistArticles(articles: PreparedFetchedArticleDto[]): Promise<Article[]>;
}

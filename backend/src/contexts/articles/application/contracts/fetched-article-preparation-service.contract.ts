import type { FetchedArticle } from '../../domain/contracts/fetch-articles.contract';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

export interface FetchedArticlePreparationServiceContract {
  prepare(article: FetchedArticle): PreparedFetchedArticleDto | null;
}

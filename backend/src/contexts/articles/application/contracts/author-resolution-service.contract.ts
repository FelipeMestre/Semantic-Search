import type { PersistedAuthor } from '../../../../shared/infrastructure/database/contracts/persisted-author-repository.contract';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

export interface AuthorResolutionServiceContract {
  loadAuthorMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedAuthor>>;

  resolveAuthor(
    article: PreparedFetchedArticleDto,
    authorMap: Map<string, PersistedAuthor>,
  ): Promise<PersistedAuthor>;
}

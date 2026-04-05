import { Inject, Injectable } from '@nestjs/common';
import { PERSISTED_AUTHOR_REPOSITORY } from '../../../../shared/infrastructure/database/database.constants';
import type {
  PersistedAuthor,
  PersistedAuthorRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-author-repository.contract';
import type { AuthorResolutionServiceContract } from '../contracts/author-resolution-service.contract';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

@Injectable()
export class AuthorResolutionService implements AuthorResolutionServiceContract {
  constructor(
    @Inject(PERSISTED_AUTHOR_REPOSITORY)
    private readonly persistedAuthorRepository: PersistedAuthorRepositoryContract,
  ) {}

  async loadAuthorMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedAuthor>> {
    const uniqueNormalizedNames = this.getUniqueValues(
      articles.map((article) => article.normalizedAuthor),
    );

    const authors = await this.persistedAuthorRepository.findByNormalizedNames(
      uniqueNormalizedNames,
    );

    return new Map(
      authors.map((author) => [author.normalizedName, author] as const),
    );
  }

  async resolveAuthor(
    article: PreparedFetchedArticleDto,
    authorMap: Map<string, PersistedAuthor>,
  ): Promise<PersistedAuthor> {
    const existingAuthor = authorMap.get(article.normalizedAuthor);

    if (existingAuthor) {
      return existingAuthor;
    }

    const createdAuthor = await this.persistedAuthorRepository.save({
      name: article.author,
      normalizedName: article.normalizedAuthor,
    });

    authorMap.set(createdAuthor.normalizedName, createdAuthor);

    return createdAuthor;
  }

  private getUniqueValues(values: string[]): string[] {
    return Array.from(new Set(values));
  }
}

import { Article } from '../../domain/entities/article.entity';

export class PreparedFetchedArticleDto {
  constructor(
    public readonly sourceId: string | null,
    public readonly sourceName: string,
    public readonly normalizedSourceName: string,
    public readonly author: string,
    public readonly normalizedAuthor: string,
    public readonly title: string,
    public readonly description: string | null,
    public readonly url: string,
    public readonly imageUrl: string | null,
    public readonly publishedAt: string,
    public readonly content: string,
  ) {}

  toArticle(
    sourceName = this.sourceName,
    author = this.author,
    outletTypes: string[] = [],
    topics: string[] = [],
    countryCode: string | null = null,
  ): Article {
    return new Article(
      this.sourceId,
      sourceName,
      this.normalizedSourceName,
      outletTypes,
      topics,
      countryCode,
      author,
      this.title,
      this.description,
      this.url,
      this.imageUrl,
      this.publishedAt,
      this.content,
    );
  }
}

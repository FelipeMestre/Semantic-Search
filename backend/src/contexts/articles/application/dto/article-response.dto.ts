import { Article } from '../../domain/entities/article.entity';

export class ArticleResponseDto {
  constructor(
    public readonly sourceId: string | null,
    public readonly sourceName: string,
    public readonly author: string | null,
    public readonly title: string,
    public readonly description: string | null,
    public readonly url: string,
    public readonly imageUrl: string | null,
    public readonly publishedAt: string,
    public readonly content: string | null,
  ) {}

  static fromDomain(article: Article): ArticleResponseDto {
    return new ArticleResponseDto(
      article.sourceId,
      article.sourceName,
      article.author,
      article.title,
      article.description,
      article.url,
      article.imageUrl,
      article.publishedAt,
      article.content,
    );
  }
}

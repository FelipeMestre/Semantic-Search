import type { MatchedArticle } from '../../domain/entities/matched-article.entity';

function roundScore(value: number): number {
  return Number(value.toFixed(4));
}

export class MatchedArticleResponseDto {
  constructor(
    public readonly url: string,
    public readonly title: string,
    public readonly outletName: string,
    public readonly publishedAt: string,
    public readonly description: string | undefined,
    public readonly similarityScore: number,
    public readonly recencyScore: number,
    public readonly topics: string[],
  ) {}

  static fromDomain(article: MatchedArticle): MatchedArticleResponseDto {
    return new MatchedArticleResponseDto(
      article.url,
      article.title,
      article.outletName,
      article.publishedAt,
      article.description,
      roundScore(article.similarityScore),
      roundScore(article.recencyScore),
      article.topics,
    );
  }
}

export class Article {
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
}

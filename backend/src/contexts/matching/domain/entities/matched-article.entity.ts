export class MatchedArticle {
  constructor(
    public readonly articleKey: string,
    public readonly url: string,
    public readonly title: string,
    public readonly outletName: string,
    public readonly publishedAt: string,
    public readonly description: string | undefined,
    public readonly similarityScore: number,
    public readonly recencyScore: number,
    public readonly topics: string[],
  ) {}
}

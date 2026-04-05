export interface DeduplicatableArticle {
  readonly url: string;
}

export interface ArticlesBatchDeduplicationContract {
  deduplicate<T extends DeduplicatableArticle>(articles: T[]): T[];
}

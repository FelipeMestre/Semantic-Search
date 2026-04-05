export interface ArticleIndexabilityValidatorContract {
  isIndexable(outletTypes: string[], topics: string[]): boolean;
}

export interface MinimumArticleFieldsValidationInput {
  url: string | null;
  sourceName: string | null;
  author: string | null;
  title: string | null;
  publishedAt: string | null;
  content: string | null;
}

export interface ArticleMinimumFieldsValidatorContract {
  isValid(input: MinimumArticleFieldsValidationInput): boolean;
}

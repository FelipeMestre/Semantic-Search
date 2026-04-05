export interface ArticleContentSanitizerContract {
  sanitize(content: string | null | undefined): string | null;
}

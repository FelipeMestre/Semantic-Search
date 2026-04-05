export interface ArticleUrlCanonicalizerContract {
  canonicalize(url: string | null | undefined): string | null;
}

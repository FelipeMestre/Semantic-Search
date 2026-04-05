export interface AuthorNameNormalizationInput {
  authorName: string | null | undefined;
  outletNormalizedName?: string | null;
}

export interface AuthorNameNormalizerContract {
  normalize(input: AuthorNameNormalizationInput): string | null;
}

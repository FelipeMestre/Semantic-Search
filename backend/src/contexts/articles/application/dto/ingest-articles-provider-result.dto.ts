import type { ArticleProviderName } from '../../articles.constants';

export interface IngestArticlesProviderResultDto {
  provider: ArticleProviderName;
  query: string;
  totalResults: number;
}

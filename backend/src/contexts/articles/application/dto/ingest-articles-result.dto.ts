import type { Article } from '../../domain/entities/article.entity';
import type { IngestArticlesProviderResultDto } from './ingest-articles-provider-result.dto';

export interface IngestArticlesResultDto {
  totalResults: number;
  providerResults: IngestArticlesProviderResultDto[];
  articles: Article[];
}

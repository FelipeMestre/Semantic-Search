import type { IngestArticlesRequestDto } from '../dto/ingest-articles-request.dto';
import type { IngestArticlesResultDto } from '../dto/ingest-articles-result.dto';

export interface ArticleIngestionOrchestratorContract {
  ingestArticles(params: {
    request: IngestArticlesRequestDto;
    domains: string[];
  }): Promise<IngestArticlesResultDto>;
}

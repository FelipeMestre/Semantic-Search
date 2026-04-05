import type { IngestArticlesRequestDto } from '../dto/ingest-articles-request.dto';
import type { IngestArticlesResultDto } from '../dto/ingest-articles-result.dto';

export interface ArticleIngestionServiceContract {
  ingestArticles(
    request: IngestArticlesRequestDto,
  ): Promise<IngestArticlesResultDto>;
}

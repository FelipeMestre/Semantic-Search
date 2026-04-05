import type { IngestArticlesRequestDto } from '../dto/ingest-articles-request.dto';

export interface IngestArticlesRequestValidatorContract {
  validate(request: IngestArticlesRequestDto): void;
}

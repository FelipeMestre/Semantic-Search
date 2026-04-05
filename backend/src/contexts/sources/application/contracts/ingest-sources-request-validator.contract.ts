import type { IngestSourcesRequestDto } from '../dto/ingest-sources-request.dto';

export interface IngestSourcesRequestValidatorContract {
  validate(request: IngestSourcesRequestDto): void;
}

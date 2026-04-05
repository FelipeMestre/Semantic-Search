import type { IngestSourcesRequestDto } from '../dto/ingest-sources-request.dto';
import type { IngestSourcesResultDto } from '../dto/ingest-sources-result.dto';

export interface SourcesIngestionServiceContract {
  ingestSources(
    request: IngestSourcesRequestDto,
  ): Promise<IngestSourcesResultDto>;
}

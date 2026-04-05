import type { Source } from '../../domain/entities/source.entity';
import type { PersistSourcesSummaryDto } from '../dto/persist-sources-summary.dto';

export interface SourcesPersistenceServiceContract {
  persistSources(
    provider: string,
    sources: Source[],
  ): Promise<PersistSourcesSummaryDto>;
}

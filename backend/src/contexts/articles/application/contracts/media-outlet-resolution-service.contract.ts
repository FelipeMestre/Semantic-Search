import type { PersistedMediaOutlet } from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-repository.contract';
import type { PersistedMediaOutletSource } from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-source-repository.contract';
import type { PersistedMediaOutletSynonym } from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-synonym-repository.contract';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

export interface MediaOutletLookupMaps {
  outletMap: Map<string, PersistedMediaOutlet>;
  outletByDomainMap: Map<string, PersistedMediaOutlet>;
  synonymMap: Map<string, PersistedMediaOutletSynonym>;
  sourceIdMap: Map<string, PersistedMediaOutletSource>;
}

export interface MediaOutletResolutionServiceContract {
  loadLookupMaps(
    articles: PreparedFetchedArticleDto[],
  ): Promise<MediaOutletLookupMaps>;

  collectReferencedMediaOutletIds(
    lookupMaps: MediaOutletLookupMaps,
  ): string[];

  resolveMediaOutlet(
    article: PreparedFetchedArticleDto,
    lookupMaps: MediaOutletLookupMaps,
    outletTypesMap: Map<string, string[]>,
  ): Promise<PersistedMediaOutlet>;
}

import { Inject, Injectable } from '@nestjs/common';
import {
  PERSISTED_MEDIA_OUTLET_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY,
} from '../../../../shared/infrastructure/database/database.constants';
import type {
  PersistedMediaOutlet,
  PersistedMediaOutletRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-repository.contract';
import type {
  PersistedMediaOutletSource,
  PersistedMediaOutletSourceRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-source-repository.contract';
import type {
  PersistedMediaOutletSynonym,
  PersistedMediaOutletSynonymRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-synonym-repository.contract';
import { NEWSAPI_PROVIDER_NAME } from '../../../../shared/infrastructure/dataProvider/newsapi/newsapi.constants';
import { normalizeOutletDomain } from '../../../../shared/utils/outlet-normalization.util';
import type {
  MediaOutletLookupMaps,
  MediaOutletResolutionServiceContract,
} from '../contracts/media-outlet-resolution-service.contract';
import type { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';

@Injectable()
export class MediaOutletResolutionService
  implements MediaOutletResolutionServiceContract
{
  constructor(
    @Inject(PERSISTED_MEDIA_OUTLET_REPOSITORY)
    private readonly persistedMediaOutletRepository: PersistedMediaOutletRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY)
    private readonly persistedMediaOutletSynonymRepository: PersistedMediaOutletSynonymRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY)
    private readonly persistedMediaOutletSourceRepository: PersistedMediaOutletSourceRepositoryContract,
  ) {}

  async loadLookupMaps(
    articles: PreparedFetchedArticleDto[],
  ): Promise<MediaOutletLookupMaps> {
    const [outletMap, outletByDomainMap, synonymMap, sourceIdMap] =
      await Promise.all([
        this.loadOutletMap(articles),
        this.loadOutletByDomainMap(articles),
        this.loadSynonymMap(articles),
        this.loadSourceIdMap(articles),
      ]);

    return { outletMap, outletByDomainMap, synonymMap, sourceIdMap };
  }

  collectReferencedMediaOutletIds(
    lookupMaps: MediaOutletLookupMaps,
  ): string[] {
    return Array.from(
      new Set(
        [
          ...Array.from(lookupMaps.outletMap.values()).map(
            (outlet) => outlet.id,
          ),
          ...Array.from(lookupMaps.outletByDomainMap.values()).map(
            (outlet) => outlet.id,
          ),
          ...Array.from(lookupMaps.synonymMap.values()).map(
            (synonym) => synonym.mediaOutlet.id,
          ),
          ...Array.from(lookupMaps.sourceIdMap.values()).map(
            (sourceRecord) => sourceRecord.mediaOutlet.id,
          ),
        ].filter((value): value is string => typeof value === 'string'),
      ),
    );
  }

  async resolveMediaOutlet(
    article: PreparedFetchedArticleDto,
    lookupMaps: MediaOutletLookupMaps,
    outletTypesMap: Map<string, string[]>,
  ): Promise<PersistedMediaOutlet> {
    const normalizedArticleDomain = normalizeOutletDomain(article.url);
    const existingBySourceId = article.sourceId
      ? lookupMaps.sourceIdMap.get(article.sourceId)?.mediaOutlet
      : null;
    const existingSynonym = lookupMaps.synonymMap.get(
      article.normalizedSourceName,
    );

    if (existingBySourceId) {
      if (!lookupMaps.outletMap.has(existingBySourceId.normalizedName)) {
        lookupMaps.outletMap.set(
          existingBySourceId.normalizedName,
          existingBySourceId,
        );
      }

      if (existingBySourceId.normalizedDomain) {
        lookupMaps.outletByDomainMap.set(
          existingBySourceId.normalizedDomain,
          existingBySourceId,
        );
      }

      await this.ensureMediaOutletSynonym(
        article,
        existingBySourceId,
        lookupMaps.synonymMap,
      );
      return existingBySourceId;
    }

    if (existingSynonym) {
      return existingSynonym.mediaOutlet;
    }

    const existingOutlet = lookupMaps.outletMap.get(
      article.normalizedSourceName,
    );

    if (existingOutlet) {
      await this.ensureMediaOutletSynonym(
        article,
        existingOutlet,
        lookupMaps.synonymMap,
      );
      return existingOutlet;
    }

    if (normalizedArticleDomain) {
      const existingOutletByDomain = lookupMaps.outletByDomainMap.get(
        normalizedArticleDomain,
      );

      if (existingOutletByDomain) {
        await this.ensureMediaOutletSynonym(
          article,
          existingOutletByDomain,
          lookupMaps.synonymMap,
        );
        return existingOutletByDomain;
      }
    }

    const createdOutlet = await this.persistedMediaOutletRepository.save({
      name: article.sourceName,
      normalizedName: article.normalizedSourceName,
      homepageUrl: article.url,
      normalizedDomain: normalizedArticleDomain,
      country: null,
      outletTypes: [],
    });

    lookupMaps.outletMap.set(createdOutlet.normalizedName, createdOutlet);
    outletTypesMap.set(createdOutlet.id as string, []);

    if (createdOutlet.normalizedDomain) {
      lookupMaps.outletByDomainMap.set(
        createdOutlet.normalizedDomain,
        createdOutlet,
      );
    }

    await this.ensureMediaOutletSynonym(
      article,
      createdOutlet,
      lookupMaps.synonymMap,
    );

    return createdOutlet;
  }

  private async loadOutletMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedMediaOutlet>> {
    const outlets =
      await this.persistedMediaOutletRepository.findByNormalizedNames(
        this.getUniqueValues(
          articles.map((article) => article.normalizedSourceName),
        ),
      );

    return new Map(
      outlets.map((outlet) => [outlet.normalizedName, outlet] as const),
    );
  }

  private async loadOutletByDomainMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedMediaOutlet>> {
    const normalizedDomains = this.getUniqueValues(
      articles
        .map((article) => normalizeOutletDomain(article.url))
        .filter((value): value is string => Boolean(value)),
    );

    const outlets =
      await this.persistedMediaOutletRepository.findByNormalizedDomains(
        normalizedDomains,
      );

    return new Map(
      outlets
        .filter((outlet) => Boolean(outlet.normalizedDomain))
        .map(
          (outlet) => [outlet.normalizedDomain as string, outlet] as const,
        ),
    );
  }

  private async loadSynonymMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedMediaOutletSynonym>> {
    const synonyms =
      await this.persistedMediaOutletSynonymRepository.findByNormalizedSynonyms(
        this.getUniqueValues(
          articles.map((article) => article.normalizedSourceName),
        ),
      );

    return new Map(
      synonyms.map(
        (synonym) => [synonym.normalizedSynonym, synonym] as const,
      ),
    );
  }

  private async loadSourceIdMap(
    articles: PreparedFetchedArticleDto[],
  ): Promise<Map<string, PersistedMediaOutletSource>> {
    const sourceIds = this.getUniqueValues(
      articles
        .map((article) => article.sourceId)
        .filter((sourceId): sourceId is string => Boolean(sourceId)),
    );

    const sourceRecords =
      await this.persistedMediaOutletSourceRepository.findByProviderNameAndSourceIds(
        NEWSAPI_PROVIDER_NAME,
        sourceIds,
      );

    return new Map(
      sourceRecords.map(
        (sourceRecord) =>
          [sourceRecord.providerSourceId, sourceRecord] as const,
      ),
    );
  }

  private async ensureMediaOutletSynonym(
    article: PreparedFetchedArticleDto,
    mediaOutlet: PersistedMediaOutlet,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
  ): Promise<void> {
    if (synonymMap.has(article.normalizedSourceName)) {
      return;
    }

    const createdSynonym =
      await this.persistedMediaOutletSynonymRepository.save({
        synonym: article.sourceName,
        normalizedSynonym: article.normalizedSourceName,
        mediaOutlet,
      });

    synonymMap.set(createdSynonym.normalizedSynonym, createdSynonym);
  }

  private getUniqueValues(values: string[]): string[] {
    return Array.from(new Set(values));
  }
}

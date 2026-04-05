import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE_UNIT_OF_WORK,
  PERSISTED_COUNTRY_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_OUTLET_TYPE_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY,
  PERSISTED_OUTLET_TYPE_REPOSITORY,
} from '../../../../shared/infrastructure/database/database.constants';
import type { DatabaseUnitOfWorkContract } from '../../../../shared/infrastructure/database/contracts/database-unit-of-work.contract';
import type {
  PersistedCountry,
  PersistedCountryRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-country-repository.contract';
import type {
  PersistedMediaOutlet,
  PersistedMediaOutletRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-repository.contract';
import type { PersistedMediaOutletOutletTypeRepositoryContract } from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-outlet-type-repository.contract';
import type {
  PersistedMediaOutletSource,
  PersistedMediaOutletSourceRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-source-repository.contract';
import type {
  PersistedMediaOutletSynonym,
  PersistedMediaOutletSynonymRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-synonym-repository.contract';
import type {
  PersistedOutletType,
  PersistedOutletTypeRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-outlet-type-repository.contract';
import { normalizeCountryCode } from '../../../../shared/utils/country.util';
import {
  normalizeOutletDomain,
  normalizeOutletName,
} from '../../../../shared/utils/outlet-normalization.util';
import type { SourcesPersistenceServiceContract } from '../contracts/sources-persistence-service.contract';
import { PersistSourcesSummaryDto } from '../dto/persist-sources-summary.dto';
import { Source } from '../../domain/entities/source.entity';
import { CountryNameResolverService } from '../../domain/services/country-name-resolver.service';
import { OutletTaxonomyNormalizationService } from '../../domain/services/outlet-taxonomy-normalization.service';
import { SourceLanguagePolicyService } from '../../domain/services/source-language-policy.service';

interface PreparedSource {
  source: Source;
  normalizedName: string;
  normalizedDomain: string;
  normalizedCountryCode: string;
  outletType: PersistedOutletType;
  country: PersistedCountry;
}

@Injectable()
export class SourcesPersistenceService implements SourcesPersistenceServiceContract {
  constructor(
    @Inject(DATABASE_UNIT_OF_WORK)
    private readonly databaseUnitOfWork: DatabaseUnitOfWorkContract,
    @Inject(PERSISTED_COUNTRY_REPOSITORY)
    private readonly persistedCountryRepository: PersistedCountryRepositoryContract,
    @Inject(PERSISTED_OUTLET_TYPE_REPOSITORY)
    private readonly persistedOutletTypeRepository: PersistedOutletTypeRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_REPOSITORY)
    private readonly persistedMediaOutletRepository: PersistedMediaOutletRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_SYNONYM_REPOSITORY)
    private readonly persistedMediaOutletSynonymRepository: PersistedMediaOutletSynonymRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY)
    private readonly persistedMediaOutletSourceRepository: PersistedMediaOutletSourceRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_OUTLET_TYPE_REPOSITORY)
    private readonly persistedMediaOutletOutletTypeRepository: PersistedMediaOutletOutletTypeRepositoryContract,
    private readonly countryNameResolverService: CountryNameResolverService,
    private readonly outletTaxonomyNormalizationService: OutletTaxonomyNormalizationService,
    private readonly sourceLanguagePolicyService: SourceLanguagePolicyService,
  ) {}

  async persistSources(
    provider: string,
    sources: Source[],
  ): Promise<PersistSourcesSummaryDto> {
    return this.databaseUnitOfWork.execute(async () => {
      const summary = {
        fetched: sources.length,
        persistedSources: 0,
        createdOutlets: 0,
        updatedOutlets: 0,
        createdCountries: 0,
        createdOutletTypes: 0,
        skippedNonEnglish: 0,
      };

      const preparedSources = await this.prepareSources(sources, summary);

      if (preparedSources.length === 0) {
        return new PersistSourcesSummaryDto(
          summary.fetched,
          summary.persistedSources,
          summary.createdOutlets,
          summary.updatedOutlets,
          summary.createdCountries,
          summary.createdOutletTypes,
          summary.skippedNonEnglish,
        );
      }

      const existingSources =
        await this.persistedMediaOutletSourceRepository.findByProviderNameAndSourceIds(
          provider,
          preparedSources.map(({ source }) => source.providerSourceId),
        );
      const outletMap = await this.loadOutletMap(preparedSources);
      const outletByDomainMap =
        await this.loadOutletByDomainMap(preparedSources);
      const synonymMap = await this.loadSynonymMap(preparedSources);
      const existingSourceMap = new Map(
        existingSources.map(
          (sourceRecord) =>
            [sourceRecord.providerSourceId, sourceRecord] as const,
        ),
      );
      const linkMap = await this.loadOutletTypeLinkMap(
        existingSources,
        outletMap,
        outletByDomainMap,
        synonymMap,
      );

      for (const preparedSource of preparedSources) {
        const mediaOutlet = await this.resolveMediaOutlet(
          preparedSource,
          outletMap,
          outletByDomainMap,
          synonymMap,
          existingSourceMap,
          summary,
        );

        await this.ensureMediaOutletSynonym(
          preparedSource,
          mediaOutlet,
          synonymMap,
        );
        await this.ensureOutletTypeRelation(
          mediaOutlet,
          preparedSource.outletType,
          linkMap,
        );
        await this.upsertProviderSource(
          provider,
          preparedSource,
          mediaOutlet,
          existingSourceMap,
          summary,
        );
      }

      return new PersistSourcesSummaryDto(
        summary.fetched,
        summary.persistedSources,
        summary.createdOutlets,
        summary.updatedOutlets,
        summary.createdCountries,
        summary.createdOutletTypes,
        summary.skippedNonEnglish,
      );
    });
  }

  private async prepareSources(
    sources: Source[],
    summary: {
      createdCountries: number;
      createdOutletTypes: number;
      skippedNonEnglish: number;
    },
  ): Promise<PreparedSource[]> {
    const preparedSources: PreparedSource[] = [];
    const countryMap = new Map<string, PersistedCountry>();
    const outletTypeMap = new Map<string, PersistedOutletType>();

    for (const source of sources) {
      if (!this.sourceLanguagePolicyService.isSupported(source)) {
        summary.skippedNonEnglish += 1;
        continue;
      }

      const normalizedName = normalizeOutletName(source.name);
      const normalizedDomain = normalizeOutletDomain(source.url);
      const normalizedCountryCode = normalizeCountryCode(source.countryCode);
      const normalizedCategory =
        this.outletTaxonomyNormalizationService.normalizeCategory(
          source.category,
        );

      if (
        !normalizedName ||
        !normalizedDomain ||
        !normalizedCountryCode ||
        !normalizedCategory
      ) {
        continue;
      }

      let country = countryMap.get(normalizedCountryCode);

      if (!country) {
        const existingCountry =
          await this.persistedCountryRepository.findByCode(
            normalizedCountryCode,
          );
        country =
          existingCountry ??
          (await this.persistedCountryRepository.save({
            code: normalizedCountryCode,
            name: this.countryNameResolverService.resolve(
              normalizedCountryCode,
            ),
          }));

        if (!existingCountry) {
          summary.createdCountries += 1;
        }

        countryMap.set(normalizedCountryCode, country);
      }

      let outletType = outletTypeMap.get(normalizedCategory.slug);

      if (!outletType) {
        const existingOutletType =
          await this.persistedOutletTypeRepository.findBySlug(
            normalizedCategory.slug,
          );
        outletType =
          existingOutletType ??
          (await this.persistedOutletTypeRepository.save({
            slug: normalizedCategory.slug,
            displayName: normalizedCategory.displayName,
          }));

        if (!existingOutletType) {
          summary.createdOutletTypes += 1;
        }

        outletTypeMap.set(normalizedCategory.slug, outletType);
      }

      preparedSources.push({
        source,
        normalizedName,
        normalizedDomain,
        normalizedCountryCode,
        country,
        outletType,
      });
    }

    return preparedSources;
  }

  private async loadOutletMap(
    sources: PreparedSource[],
  ): Promise<Map<string, PersistedMediaOutlet>> {
    const outlets =
      await this.persistedMediaOutletRepository.findByNormalizedNames(
        Array.from(new Set(sources.map((source) => source.normalizedName))),
      );

    return new Map(
      outlets.map((outlet) => [outlet.normalizedName, outlet] as const),
    );
  }

  private async loadOutletByDomainMap(
    sources: PreparedSource[],
  ): Promise<Map<string, PersistedMediaOutlet>> {
    const outlets =
      await this.persistedMediaOutletRepository.findByNormalizedDomains(
        Array.from(new Set(sources.map((source) => source.normalizedDomain))),
      );

    return new Map(
      outlets
        .filter((outlet) => Boolean(outlet.normalizedDomain))
        .map((outlet) => [outlet.normalizedDomain as string, outlet] as const),
    );
  }

  private async loadSynonymMap(
    sources: PreparedSource[],
  ): Promise<Map<string, PersistedMediaOutletSynonym>> {
    const synonyms =
      await this.persistedMediaOutletSynonymRepository.findByNormalizedSynonyms(
        Array.from(new Set(sources.map((source) => source.normalizedName))),
      );

    return new Map(
      synonyms.map((synonym) => [synonym.normalizedSynonym, synonym] as const),
    );
  }

  private async loadOutletTypeLinkMap(
    existingSources: PersistedMediaOutletSource[],
    outletMap: Map<string, PersistedMediaOutlet>,
    outletByDomainMap: Map<string, PersistedMediaOutlet>,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
  ): Promise<Set<string>> {
    const mediaOutletIds = Array.from(
      new Set(
        [
          ...existingSources.map((source) => source.mediaOutlet.id),
          ...Array.from(outletMap.values()).map((outlet) => outlet.id),
          ...Array.from(outletByDomainMap.values()).map((outlet) => outlet.id),
          ...Array.from(synonymMap.values()).map(
            (synonym) => synonym.mediaOutlet.id,
          ),
        ].filter((value): value is string => typeof value === 'string'),
      ),
    );

    const links =
      await this.persistedMediaOutletOutletTypeRepository.findByMediaOutletIds(
        mediaOutletIds,
      );

    return new Set(
      links.map((link) => `${link.mediaOutlet.id}:${link.outletType.id}`),
    );
  }

  private async resolveMediaOutlet(
    preparedSource: PreparedSource,
    outletMap: Map<string, PersistedMediaOutlet>,
    outletByDomainMap: Map<string, PersistedMediaOutlet>,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
    existingSourceMap: Map<string, PersistedMediaOutletSource>,
    summary: { createdOutlets: number; updatedOutlets: number },
  ): Promise<PersistedMediaOutlet> {
    const existingSource = existingSourceMap.get(
      preparedSource.source.providerSourceId,
    );
    const existingByName = outletMap.get(preparedSource.normalizedName);
    const existingBySynonym = synonymMap.get(
      preparedSource.normalizedName,
    )?.mediaOutlet;
    const existingByDomain = outletByDomainMap.get(
      preparedSource.normalizedDomain,
    );

    const matchedOutlet =
      existingSource?.mediaOutlet ??
      existingByName ??
      existingBySynonym ??
      existingByDomain ??
      null;

    if (!matchedOutlet) {
      const createdOutlet = await this.persistedMediaOutletRepository.save({
        name: preparedSource.source.name,
        normalizedName: preparedSource.normalizedName,
        homepageUrl: preparedSource.source.url,
        normalizedDomain: preparedSource.normalizedDomain,
        country: preparedSource.country,
      });

      summary.createdOutlets += 1;
      outletMap.set(createdOutlet.normalizedName, createdOutlet);

      if (createdOutlet.normalizedDomain) {
        outletByDomainMap.set(createdOutlet.normalizedDomain, createdOutlet);
      }

      return createdOutlet;
    }

    const mergedOutlet: PersistedMediaOutlet = {
      ...matchedOutlet,
      homepageUrl: matchedOutlet.homepageUrl ?? preparedSource.source.url,
      normalizedDomain:
        matchedOutlet.normalizedDomain ?? preparedSource.normalizedDomain,
      country: matchedOutlet.country ?? preparedSource.country,
    };

    const requiresUpdate =
      mergedOutlet.homepageUrl !== matchedOutlet.homepageUrl ||
      mergedOutlet.normalizedDomain !== matchedOutlet.normalizedDomain ||
      mergedOutlet.country?.id !== matchedOutlet.country?.id;

    if (!requiresUpdate) {
      if (!outletMap.has(matchedOutlet.normalizedName)) {
        outletMap.set(matchedOutlet.normalizedName, matchedOutlet);
      }

      if (matchedOutlet.normalizedDomain) {
        outletByDomainMap.set(matchedOutlet.normalizedDomain, matchedOutlet);
      }

      return matchedOutlet;
    }

    const updatedOutlet =
      await this.persistedMediaOutletRepository.save(mergedOutlet);

    summary.updatedOutlets += 1;
    outletMap.set(updatedOutlet.normalizedName, updatedOutlet);

    if (updatedOutlet.normalizedDomain) {
      outletByDomainMap.set(updatedOutlet.normalizedDomain, updatedOutlet);
    }

    return updatedOutlet;
  }

  private async ensureMediaOutletSynonym(
    preparedSource: PreparedSource,
    mediaOutlet: PersistedMediaOutlet,
    synonymMap: Map<string, PersistedMediaOutletSynonym>,
  ): Promise<void> {
    if (synonymMap.has(preparedSource.normalizedName)) {
      return;
    }

    const createdSynonym =
      await this.persistedMediaOutletSynonymRepository.save({
        synonym: preparedSource.source.name,
        normalizedSynonym: preparedSource.normalizedName,
        mediaOutlet,
      });

    synonymMap.set(createdSynonym.normalizedSynonym, createdSynonym);
  }

  private async ensureOutletTypeRelation(
    mediaOutlet: PersistedMediaOutlet,
    outletType: PersistedOutletType,
    linkMap: Set<string>,
  ): Promise<void> {
    const linkKey = `${mediaOutlet.id}:${outletType.id}`;

    if (linkMap.has(linkKey)) {
      return;
    }

    await this.persistedMediaOutletOutletTypeRepository.save({
      mediaOutlet,
      outletType,
    });
    linkMap.add(linkKey);
  }

  private async upsertProviderSource(
    provider: string,
    preparedSource: PreparedSource,
    mediaOutlet: PersistedMediaOutlet,
    existingSourceMap: Map<string, PersistedMediaOutletSource>,
    summary: { persistedSources: number },
  ): Promise<void> {
    const existingSource = existingSourceMap.get(
      preparedSource.source.providerSourceId,
    );

    const sourceToSave: PersistedMediaOutletSource = {
      id: existingSource?.id,
      providerName: provider,
      providerSourceId: preparedSource.source.providerSourceId,
      name: preparedSource.source.name,
      normalizedName: preparedSource.normalizedName,
      description: preparedSource.source.description,
      url: preparedSource.source.url,
      normalizedDomain: preparedSource.normalizedDomain,
      language: preparedSource.source.language,
      rawCategory: preparedSource.source.category,
      countryCode: preparedSource.normalizedCountryCode,
      mediaOutlet,
    };

    const savedSource =
      await this.persistedMediaOutletSourceRepository.save(sourceToSave);
    existingSourceMap.set(savedSource.providerSourceId, savedSource);
    summary.persistedSources += 1;
  }
}

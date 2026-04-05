import { Inject, Injectable } from '@nestjs/common';
import {
  PERSISTED_COUNTRY_REPOSITORY,
  PERSISTED_OUTLET_TYPE_REPOSITORY,
} from '../../../../shared/infrastructure/database/database.constants';
import type { PersistedCountryRepositoryContract } from '../../../../shared/infrastructure/database/contracts/persisted-country-repository.contract';
import type { PersistedOutletTypeRepositoryContract } from '../../../../shared/infrastructure/database/contracts/persisted-outlet-type-repository.contract';
import type { SourcesCatalogServiceContract } from '../contracts/sources-catalog-service.contract';
import { CategoryCatalogItemDto } from '../dto/category-catalog-item.dto';
import { CountryCatalogItemDto } from '../dto/country-catalog-item.dto';

@Injectable()
export class SourcesCatalogService implements SourcesCatalogServiceContract {
  constructor(
    @Inject(PERSISTED_OUTLET_TYPE_REPOSITORY)
    private readonly persistedOutletTypeRepository: PersistedOutletTypeRepositoryContract,
    @Inject(PERSISTED_COUNTRY_REPOSITORY)
    private readonly persistedCountryRepository: PersistedCountryRepositoryContract,
  ) {}

  async listCategories(): Promise<CategoryCatalogItemDto[]> {
    const outletTypes = await this.persistedOutletTypeRepository.listAll();

    return outletTypes.map(
      (outletType) =>
        new CategoryCatalogItemDto(outletType.slug, outletType.displayName),
    );
  }

  async listCountries(): Promise<CountryCatalogItemDto[]> {
    const countries = await this.persistedCountryRepository.listAll();

    return countries.map(
      (country) => new CountryCatalogItemDto(country.code, country.name),
    );
  }
}

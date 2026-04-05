import type { CategoryCatalogItemDto } from '../dto/category-catalog-item.dto';
import type { CountryCatalogItemDto } from '../dto/country-catalog-item.dto';

export interface SourcesCatalogServiceContract {
  listCategories(): Promise<CategoryCatalogItemDto[]>;
  listCountries(): Promise<CountryCatalogItemDto[]>;
}

import type { OutletTypeOption } from "./types";

export interface SourceCategoryApiDto {
  slug: string;
  displayName: string;
}

export interface SourcesHttpClient {
  listCategories(): Promise<SourceCategoryApiDto[]>;
}

export interface SourceCategoriesLoadResult {
  options: OutletTypeOption[];
  error: string | null;
}

import type {
  SourceCategoryApiDto,
  SourceCategoriesLoadResult,
} from "../lib/sources-contracts";

export function mapSourceCategoriesToLoadResult(
  categories: SourceCategoryApiDto[],
): SourceCategoriesLoadResult {
  return {
    options: categories.map((category) => ({
      id: category.slug,
      label: category.displayName,
    })),
    error: null,
  };
}

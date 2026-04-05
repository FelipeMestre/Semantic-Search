import { Injectable } from '@nestjs/common';
import {
  formatCategoryDisplayName,
  normalizeCategorySlug,
} from '../../../../shared/utils/outlet-normalization.util';

@Injectable()
export class OutletTaxonomyNormalizationService {
  normalizeCategory(
    category: string,
  ): { slug: string; displayName: string } | null {
    const slug = normalizeCategorySlug(category);
    const displayName = formatCategoryDisplayName(category);

    if (!slug || !displayName) {
      return null;
    }

    return {
      slug,
      displayName,
    };
  }
}

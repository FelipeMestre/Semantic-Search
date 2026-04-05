import { Injectable } from '@nestjs/common';
import {
  ARTICLE_NAME_NORMALIZATION_OPTIONS,
  ARTICLE_NAME_NORMALIZATION_PATTERNS,
} from '../../articles.constants';
import type { MediaOutletNameNormalizerContract } from '../contracts/media-outlet-name-normalizer.contract';

@Injectable()
export class MediaOutletNameNormalizer implements MediaOutletNameNormalizerContract {
  normalize(name: string | null | undefined): string | null {
    if (!name) {
      return null;
    }

    const normalizedName = name
      .normalize(ARTICLE_NAME_NORMALIZATION_OPTIONS.UNICODE_NORMALIZATION_FORM)
      .toLowerCase()
      .trim()
      .replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.LEADING_PROTOCOL, '')
      .replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.LEADING_WWW, '')
      .replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.NON_ALPHANUMERIC_RUNS, ' ')
      .replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.COLLAPSE_WHITESPACE, ' ')
      .trim();

    return normalizedName.length > 0 ? normalizedName : null;
  }
}

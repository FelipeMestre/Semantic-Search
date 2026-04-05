import { Injectable } from '@nestjs/common';
import {
  ARTICLE_AUTHOR_PLACEHOLDERS,
  ARTICLE_NAME_NORMALIZATION_OPTIONS,
  ARTICLE_NAME_NORMALIZATION_PATTERNS,
} from '../../articles.constants';
import type {
  AuthorNameNormalizerContract,
  AuthorNameNormalizationInput,
} from '../contracts/author-name-normalizer.contract';

@Injectable()
export class AuthorNameNormalizer implements AuthorNameNormalizerContract {
  normalize(input: AuthorNameNormalizationInput): string | null {
    if (!input.authorName) {
      return null;
    }

    const normalizedAuthorName = input.authorName
      .normalize(ARTICLE_NAME_NORMALIZATION_OPTIONS.UNICODE_NORMALIZATION_FORM)
      .toLowerCase()
      .trim()
      .replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.LEADING_BY_PREFIX, '')
      .replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.COLLAPSE_WHITESPACE, ' ')
      .trim();

    if (normalizedAuthorName.length === 0) {
      return null;
    }

    if (
      ARTICLE_AUTHOR_PLACEHOLDERS.some(
        (placeholderAuthorName) =>
          placeholderAuthorName === normalizedAuthorName,
      )
    ) {
      return null;
    }

    if (
      input.outletNormalizedName &&
      normalizedAuthorName === input.outletNormalizedName
    ) {
      return null;
    }

    return normalizedAuthorName;
  }
}

import { Injectable } from '@nestjs/common';
import {
  ARTICLE_CONTENT_SANITIZATION_OPTIONS,
  ARTICLE_CONTENT_SANITIZATION_PATTERNS,
  ARTICLE_CONTENT_SANITIZATION_SELECTORS,
} from '../../articles.constants';
import type { ArticleContentSanitizerContract } from '../contracts/article-content-sanitizer.contract';

interface HtmlToTextSelectorDefinition {
  selector: string;
  format: string;
}

interface HtmlToTextOptions {
  wordwrap?: number | false | null;
  selectors?: HtmlToTextSelectorDefinition[];
}

const { convert } = require('html-to-text') as {
  convert: (html: string, options?: HtmlToTextOptions) => string;
};

@Injectable()
export class ArticleContentSanitizer implements ArticleContentSanitizerContract {
  sanitize(content: string | null | undefined): string | null {
    if (!content) {
      return null;
    }

    const normalizedContent = content.normalize(
      ARTICLE_CONTENT_SANITIZATION_OPTIONS.UNICODE_NORMALIZATION_FORM,
    );

    const plainTextContent = convert(normalizedContent, {
      wordwrap: ARTICLE_CONTENT_SANITIZATION_OPTIONS.WORDWRAP,
      selectors: [
        {
          selector: ARTICLE_CONTENT_SANITIZATION_SELECTORS.SCRIPT,
          format: ARTICLE_CONTENT_SANITIZATION_SELECTORS.SKIP_FORMAT,
        },
        {
          selector: ARTICLE_CONTENT_SANITIZATION_SELECTORS.STYLE,
          format: ARTICLE_CONTENT_SANITIZATION_SELECTORS.SKIP_FORMAT,
        },
        {
          selector: ARTICLE_CONTENT_SANITIZATION_SELECTORS.NOSCRIPT,
          format: ARTICLE_CONTENT_SANITIZATION_SELECTORS.SKIP_FORMAT,
        },
        {
          selector: ARTICLE_CONTENT_SANITIZATION_SELECTORS.IMAGE,
          format: ARTICLE_CONTENT_SANITIZATION_SELECTORS.SKIP_FORMAT,
        },
      ],
    });

    const sanitizedContent = plainTextContent
      .replace(
        ARTICLE_CONTENT_SANITIZATION_PATTERNS.TRAILING_CHARS_ARTIFACT,
        ' ',
      )
      .replace(ARTICLE_CONTENT_SANITIZATION_PATTERNS.COLLAPSE_WHITESPACE, ' ')
      .trim();

    return ARTICLE_CONTENT_SANITIZATION_PATTERNS.HAS_ALPHANUMERIC.test(
      sanitizedContent,
    )
      ? sanitizedContent
      : null;
  }
}

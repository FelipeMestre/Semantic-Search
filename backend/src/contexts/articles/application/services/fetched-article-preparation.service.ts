import { Inject, Injectable } from '@nestjs/common';
import {
  ARTICLE_AUTHOR_SANITIZATION_PATTERNS,
  ARTICLE_CONTENT_SANITIZER,
  ARTICLE_DISPLAY_TEXT_PATTERNS,
  ARTICLE_MINIMUM_FIELDS_VALIDATOR,
  ARTICLE_NAME_NORMALIZATION_PATTERNS,
  ARTICLE_PREPARATION_OPTIONS,
  ARTICLE_URL_CANONICALIZER,
  AUTHOR_NAME_NORMALIZER,
  MEDIA_OUTLET_NAME_NORMALIZER,
} from '../../articles.constants';
import type { FetchedArticlePreparationServiceContract } from '../contracts/fetched-article-preparation-service.contract';
import { PreparedFetchedArticleDto } from '../dto/prepared-fetched-article.dto';
import type { ArticleContentSanitizerContract } from '../../domain/contracts/article-content-sanitizer.contract';
import type { ArticleMinimumFieldsValidatorContract } from '../../domain/contracts/article-minimum-fields-validator.contract';
import type { ArticleUrlCanonicalizerContract } from '../../domain/contracts/article-url-canonicalizer.contract';
import type { AuthorNameNormalizerContract } from '../../domain/contracts/author-name-normalizer.contract';
import type { MediaOutletNameNormalizerContract } from '../../domain/contracts/media-outlet-name-normalizer.contract';
import type { FetchedArticle } from '../../domain/contracts/fetch-articles.contract';

@Injectable()
export class FetchedArticlePreparationService implements FetchedArticlePreparationServiceContract {
  constructor(
    @Inject(ARTICLE_URL_CANONICALIZER)
    private readonly articleUrlCanonicalizer: ArticleUrlCanonicalizerContract,
    @Inject(ARTICLE_CONTENT_SANITIZER)
    private readonly articleContentSanitizer: ArticleContentSanitizerContract,
    @Inject(ARTICLE_MINIMUM_FIELDS_VALIDATOR)
    private readonly articleMinimumFieldsValidator: ArticleMinimumFieldsValidatorContract,
    @Inject(MEDIA_OUTLET_NAME_NORMALIZER)
    private readonly mediaOutletNameNormalizer: MediaOutletNameNormalizerContract,
    @Inject(AUTHOR_NAME_NORMALIZER)
    private readonly authorNameNormalizer: AuthorNameNormalizerContract,
  ) {}

  prepare(article: FetchedArticle): PreparedFetchedArticleDto | null {
    const sourceName = this.sanitizeSourceName(article.sourceName);
    const normalizedSourceName =
      this.mediaOutletNameNormalizer.normalize(sourceName);
    const author = this.sanitizeAuthorName(article.author);
    const normalizedAuthor = this.authorNameNormalizer.normalize({
      authorName: author,
      outletNormalizedName: normalizedSourceName,
    });
    const canonicalUrl = this.articleUrlCanonicalizer.canonicalize(article.url);
    const sanitizedContent = this.articleContentSanitizer.sanitize(
      article.content,
    );
    const title = this.sanitizeDisplayText(article.title);
    const publishedAt = this.sanitizeDisplayText(article.publishedAt);

    if (
      !normalizedSourceName ||
      !normalizedAuthor ||
      !this.articleMinimumFieldsValidator.isValid({
        url: canonicalUrl,
        sourceName,
        author,
        title,
        publishedAt,
        content: sanitizedContent,
      })
    ) {
      return null;
    }

    return new PreparedFetchedArticleDto(
      article.sourceId,
      sourceName as string,
      normalizedSourceName,
      author as string,
      normalizedAuthor,
      title as string,
      this.sanitizeOptionalDisplayText(article.description),
      canonicalUrl as string,
      this.sanitizeOptionalDisplayText(article.imageUrl),
      publishedAt as string,
      sanitizedContent as string,
    );
  }

  private sanitizeSourceName(value: string | null | undefined): string | null {
    const sanitizedValue = this.sanitizeDisplayText(value);

    return (
      sanitizedValue
        ?.replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.LEADING_PROTOCOL, '')
        .replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.LEADING_WWW, '')
        .trim() ?? null
    );
  }

  private sanitizeAuthorName(value: string | null | undefined): string | null {
    const sanitizedValue = this.sanitizeDisplayText(value);

    if (!sanitizedValue) {
      return null;
    }

    const authorWithoutLeadingBy = sanitizedValue
      .replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.LEADING_BY_PREFIX, '')
      .replace(ARTICLE_AUTHOR_SANITIZATION_PATTERNS.EMAIL, ' ')
      .replace(ARTICLE_DISPLAY_TEXT_PATTERNS.COLLAPSE_WHITESPACE, ' ')
      .trim();

    const primaryAuthor = this.extractPrimaryAuthor(authorWithoutLeadingBy)
      ?.replace(
        ARTICLE_AUTHOR_SANITIZATION_PATTERNS.TRIM_AUTHOR_PUNCTUATION,
        '',
      )
      .replace(ARTICLE_DISPLAY_TEXT_PATTERNS.COLLAPSE_WHITESPACE, ' ')
      .trim();

    return primaryAuthor && primaryAuthor.length > 0 ? primaryAuthor : null;
  }

  private sanitizeOptionalDisplayText(
    value: string | null | undefined,
  ): string | null {
    const sanitizedValue = this.sanitizeDisplayText(value);

    return sanitizedValue && sanitizedValue.length > 0 ? sanitizedValue : null;
  }

  private sanitizeDisplayText(value: string | null | undefined): string | null {
    if (!value) {
      return null;
    }

    const sanitizedValue = value
      .normalize(ARTICLE_PREPARATION_OPTIONS.UNICODE_NORMALIZATION_FORM)
      .replace(ARTICLE_DISPLAY_TEXT_PATTERNS.COLLAPSE_WHITESPACE, ' ')
      .trim();

    return sanitizedValue.length > 0 ? sanitizedValue : null;
  }

  private extractPrimaryAuthor(value: string): string | null {
    const byPipe = this.takeFirstSegment(
      value,
      ARTICLE_AUTHOR_SANITIZATION_PATTERNS.PIPE_SEPARATOR,
    );

    const bySemicolon = this.takeFirstSegment(
      byPipe,
      ARTICLE_AUTHOR_SANITIZATION_PATTERNS.SEMICOLON_SEPARATOR,
    );

    const bySlash = this.takeFirstSegment(
      bySemicolon,
      ARTICLE_AUTHOR_SANITIZATION_PATTERNS.SLASH_SEPARATOR,
    );

    const byAnd = this.takeFirstSegment(
      bySlash,
      ARTICLE_AUTHOR_SANITIZATION_PATTERNS.AND_SEPARATOR,
    );

    return this.takeFirstCommaSeparatedAuthor(byAnd);
  }

  private takeFirstSegment(value: string, separator: RegExp): string {
    const [firstSegment] = value.split(separator);

    return firstSegment?.trim() || value;
  }

  private takeFirstCommaSeparatedAuthor(value: string): string {
    const authorParts = value
      .split(ARTICLE_AUTHOR_SANITIZATION_PATTERNS.COMMA_SEPARATOR)
      .map((authorPart) => authorPart.trim())
      .filter((authorPart) => authorPart.length > 0);

    if (authorParts.length <= 1) {
      return value;
    }

    if (authorParts.length > 2) {
      return authorParts[0] as string;
    }

    const [leftAuthor, rightAuthor] = authorParts;

    if (
      this.looksLikeFullAuthorName(leftAuthor as string) &&
      this.looksLikeFullAuthorName(rightAuthor as string)
    ) {
      return leftAuthor as string;
    }

    return value;
  }

  private looksLikeFullAuthorName(value: string): boolean {
    return value.split(/\s+/u).filter((part) => part.length > 0).length >= 2;
  }
}

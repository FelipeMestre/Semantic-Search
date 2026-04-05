import { Inject, Injectable } from '@nestjs/common';
import {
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
    return (
      this.sanitizeDisplayText(value)
        ?.replace(ARTICLE_NAME_NORMALIZATION_PATTERNS.LEADING_BY_PREFIX, '')
        .trim() ?? null
    );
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
}

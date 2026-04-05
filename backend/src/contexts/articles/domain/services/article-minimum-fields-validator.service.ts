import { Injectable } from '@nestjs/common';
import type {
  ArticleMinimumFieldsValidatorContract,
  MinimumArticleFieldsValidationInput,
} from '../contracts/article-minimum-fields-validator.contract';

@Injectable()
export class ArticleMinimumFieldsValidator implements ArticleMinimumFieldsValidatorContract {
  isValid(input: MinimumArticleFieldsValidationInput): boolean {
    return (
      this.hasValue(input.url) &&
      this.hasValue(input.sourceName) &&
      this.hasValue(input.author) &&
      this.hasValue(input.title) &&
      this.hasValue(input.content) &&
      this.hasValidPublishedAt(input.publishedAt)
    );
  }

  private hasValue(value: string | null | undefined): boolean {
    return typeof value === 'string' && value.trim().length > 0;
  }

  private hasValidPublishedAt(value: string | null | undefined): boolean {
    return this.hasValue(value) && !Number.isNaN(Date.parse(value as string));
  }
}

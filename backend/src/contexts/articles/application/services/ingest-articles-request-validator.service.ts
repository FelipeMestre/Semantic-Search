import { BadRequestException, Injectable } from '@nestjs/common';
import {
  INGEST_ARTICLES_DATE_FIELDS,
  INGEST_ARTICLES_DATE_NUMBERS,
  INGEST_ARTICLES_DATE_TOKENS,
  INGEST_ARTICLES_DATE_VALIDATION_MESSAGES,
  INGEST_ARTICLES_PAGINATION_FIELDS,
  INGEST_ARTICLES_PAGINATION_NUMBERS,
  INGEST_ARTICLES_PAGINATION_VALIDATION_MESSAGES,
  INGEST_ARTICLES_VALIDATION_PATTERNS,
  type IngestArticlesDateField,
} from '../../articles.constants';
import type { IngestArticlesRequestValidatorContract } from '../contracts/ingest-articles-request-validator.contract';
import { IngestArticlesRequestDto } from '../dto/ingest-articles-request.dto';

@Injectable()
export class IngestArticlesRequestValidator implements IngestArticlesRequestValidatorContract {
  validate(request: IngestArticlesRequestDto): void {
    this.validateIso8601DateOrDatetime(
      INGEST_ARTICLES_DATE_FIELDS.FROM,
      request.from,
    );
    this.validateIso8601DateOrDatetime(
      INGEST_ARTICLES_DATE_FIELDS.TO,
      request.to,
    );
    this.validatePageNumber(request.pageNumber);
    this.validatePageSize(request.pageSize);
  }

  private validateIso8601DateOrDatetime(
    fieldName: IngestArticlesDateField,
    value?: string,
  ): void {
    if (!value) {
      return;
    }

    if (
      !INGEST_ARTICLES_VALIDATION_PATTERNS.ISO_8601_DATE_OR_DATETIME.test(value)
    ) {
      throw new BadRequestException(
        INGEST_ARTICLES_DATE_VALIDATION_MESSAGES.invalidIso8601DateOrDatetime(
          fieldName,
        ),
      );
    }

    const [datePart, timePart] = value.split(
      INGEST_ARTICLES_DATE_TOKENS.DATE_TIME_SEPARATOR,
    );
    const [year, month, day] = datePart
      .split(INGEST_ARTICLES_DATE_TOKENS.DATE_SEPARATOR)
      .map(Number);

    const utcDate = new Date(
      Date.UTC(year, month - INGEST_ARTICLES_DATE_NUMBERS.MONTH_OFFSET, day),
    );

    if (
      Number.isNaN(utcDate.getTime()) ||
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !==
        month - INGEST_ARTICLES_DATE_NUMBERS.MONTH_OFFSET ||
      utcDate.getUTCDate() !== day
    ) {
      throw new BadRequestException(
        INGEST_ARTICLES_DATE_VALIDATION_MESSAGES.invalidCalendarDate(fieldName),
      );
    }

    if (!timePart) {
      return;
    }

    const normalizedTime = timePart.replace(
      INGEST_ARTICLES_VALIDATION_PATTERNS.TIMEZONE_SUFFIX,
      '',
    );
    const [hoursFragment, minutesFragment, secondsWithFraction] =
      normalizedTime.split(INGEST_ARTICLES_DATE_TOKENS.TIME_SEPARATOR);
    const [secondsFragment] = secondsWithFraction.split(
      INGEST_ARTICLES_DATE_TOKENS.FRACTION_SEPARATOR,
    );

    const hours = Number(hoursFragment);
    const minutes = Number(minutesFragment);
    const seconds = Number(secondsFragment);

    if (
      hours < INGEST_ARTICLES_DATE_NUMBERS.MIN_TIME_VALUE ||
      hours > INGEST_ARTICLES_DATE_NUMBERS.MAX_HOURS ||
      minutes < INGEST_ARTICLES_DATE_NUMBERS.MIN_TIME_VALUE ||
      minutes > INGEST_ARTICLES_DATE_NUMBERS.MAX_MINUTES ||
      seconds < INGEST_ARTICLES_DATE_NUMBERS.MIN_TIME_VALUE ||
      seconds > INGEST_ARTICLES_DATE_NUMBERS.MAX_SECONDS
    ) {
      throw new BadRequestException(
        INGEST_ARTICLES_DATE_VALIDATION_MESSAGES.invalidTime(fieldName),
      );
    }
  }

  private validatePageNumber(value?: number): void {
    if (value === undefined) {
      return;
    }

    if (
      !Number.isInteger(value) ||
      value < INGEST_ARTICLES_PAGINATION_NUMBERS.MIN_PAGE_NUMBER
    ) {
      throw new BadRequestException(
        INGEST_ARTICLES_PAGINATION_VALIDATION_MESSAGES.invalidPositiveInteger(
          INGEST_ARTICLES_PAGINATION_FIELDS.PAGE_NUMBER,
        ),
      );
    }
  }

  private validatePageSize(value?: number): void {
    if (value === undefined) {
      return;
    }

    if (
      !Number.isInteger(value) ||
      value < INGEST_ARTICLES_PAGINATION_NUMBERS.MIN_PAGE_SIZE
    ) {
      throw new BadRequestException(
        INGEST_ARTICLES_PAGINATION_VALIDATION_MESSAGES.invalidPositiveInteger(
          INGEST_ARTICLES_PAGINATION_FIELDS.PAGE_SIZE,
        ),
      );
    }

    if (value > INGEST_ARTICLES_PAGINATION_NUMBERS.MAX_PAGE_SIZE) {
      throw new BadRequestException(
        INGEST_ARTICLES_PAGINATION_VALIDATION_MESSAGES.invalidPageSizeRange(
          INGEST_ARTICLES_PAGINATION_FIELDS.PAGE_SIZE,
        ),
      );
    }
  }
}

import { BadRequestException, Injectable } from '@nestjs/common';
import {
  SOURCES_DEFAULTS,
  SOURCE_PROVIDER_NAMES,
  SOURCES_VALIDATION_MESSAGES,
} from '../../sources.constants';
import type { IngestSourcesRequestValidatorContract } from '../contracts/ingest-sources-request-validator.contract';
import { IngestSourcesRequestDto } from '../dto/ingest-sources-request.dto';

@Injectable()
export class IngestSourcesRequestValidatorService implements IngestSourcesRequestValidatorContract {
  validate(request: IngestSourcesRequestDto): void {
    if (request.providers !== undefined && !Array.isArray(request.providers)) {
      throw new BadRequestException(
        SOURCES_VALIDATION_MESSAGES.providersMustBeArray,
      );
    }

    request.providers?.forEach((provider) => {
      if (!Object.values(SOURCE_PROVIDER_NAMES).includes(provider as never)) {
        throw new BadRequestException(
          SOURCES_VALIDATION_MESSAGES.invalidProvider(provider),
        );
      }
    });

    if (request.category !== undefined) {
      if (
        typeof request.category !== 'string' ||
        request.category.trim().length === 0
      ) {
        throw new BadRequestException(
          SOURCES_VALIDATION_MESSAGES.categoryMustBeString,
        );
      }

      request.category = request.category.trim().toLowerCase();
    }

    if (request.categories !== undefined) {
      if (!Array.isArray(request.categories)) {
        throw new BadRequestException(
          SOURCES_VALIDATION_MESSAGES.categoriesMustBeArray,
        );
      }

      request.categories = request.categories.map((category) => {
        if (typeof category !== 'string' || category.trim().length === 0) {
          throw new BadRequestException(
            SOURCES_VALIDATION_MESSAGES.categoriesMustBeArray,
          );
        }

        return category.trim().toLowerCase();
      });
    }

    if (request.country !== undefined) {
      if (
        typeof request.country !== 'string' ||
        request.country.trim().length === 0
      ) {
        throw new BadRequestException(
          SOURCES_VALIDATION_MESSAGES.countryMustBeString,
        );
      }

      request.country = request.country.trim().toLowerCase();
      return;
    }

    request.country = SOURCES_DEFAULTS.COUNTRY;
  }
}

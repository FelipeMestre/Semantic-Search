import { BadRequestException, Injectable } from '@nestjs/common';
import {
  MATCHING_GEOGRAPHY_ALIASES,
  MATCHING_VALIDATION_MESSAGES,
} from '../../matching.constants';
import type { MatchingRequestValidatorContract } from '../contracts/matching-request-validator.contract';
import { MatchingRequestDto } from '../dto/matching-request.dto';

@Injectable()
export class MatchingRequestValidatorService implements MatchingRequestValidatorContract {
  validate(request: MatchingRequestDto): void {
    if (!request.brief?.trim()) {
      throw new BadRequestException(MATCHING_VALIDATION_MESSAGES.briefRequired);
    }

    if (
      !Array.isArray(request.outletTypes) ||
      request.outletTypes.length === 0
    ) {
      throw new BadRequestException(
        MATCHING_VALIDATION_MESSAGES.outletTypesRequired,
      );
    }

    if (
      !Array.isArray(request.geographies) ||
      request.geographies.length === 0
    ) {
      throw new BadRequestException(
        MATCHING_VALIDATION_MESSAGES.geographiesRequired,
      );
    }

    request.outletTypes.forEach((value) => {
      if (typeof value !== 'string' || value.trim().length === 0) {
        throw new BadRequestException(
          MATCHING_VALIDATION_MESSAGES.invalidOutletType,
        );
      }
    });

    request.geographies.forEach((value) => {
      if (
        typeof value !== 'string' ||
        !MATCHING_GEOGRAPHY_ALIASES[value.trim().toLowerCase() as never]
      ) {
        throw new BadRequestException(
          MATCHING_VALIDATION_MESSAGES.invalidGeography(value),
        );
      }
    });

    if (request.refinements !== undefined) {
      if (!Array.isArray(request.refinements)) {
        throw new BadRequestException(
          MATCHING_VALIDATION_MESSAGES.invalidRefinements,
        );
      }

      request.refinements.forEach((value) => {
        if (typeof value !== 'string' || value.trim().length === 0) {
          throw new BadRequestException(
            MATCHING_VALIDATION_MESSAGES.invalidRefinementEntry,
          );
        }
      });
    }
  }
}

import { BadRequestException, Injectable } from '@nestjs/common';
import {
  MATCHING_GEOGRAPHIES,
  MATCHING_OUTLET_TYPES,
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
      if (!Object.values(MATCHING_OUTLET_TYPES).includes(value)) {
        throw new BadRequestException(
          MATCHING_VALIDATION_MESSAGES.invalidOutletType(value),
        );
      }
    });

    request.geographies.forEach((value) => {
      if (!Object.values(MATCHING_GEOGRAPHIES).includes(value)) {
        throw new BadRequestException(
          MATCHING_VALIDATION_MESSAGES.invalidGeography(value),
        );
      }
    });
  }
}

import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import {
  MATCHING_EXECUTION_SERVICE,
  MATCHING_HTTP_ROUTES,
  MATCHING_REQUEST_VALIDATOR,
} from '../../../matching.constants';
import type { MatchingExecutionServiceContract } from '../../../application/contracts/matching-execution-service.contract';
import type { MatchingRequestValidatorContract } from '../../../application/contracts/matching-request-validator.contract';
import { MatchingRequestDto } from '../../../application/dto/matching-request.dto';
import { MatchingResponseDto } from '../../../application/dto/matching-response.dto';

@Controller(MATCHING_HTTP_ROUTES.ROOT)
export class MatchingController {
  constructor(
    @Inject(MATCHING_REQUEST_VALIDATOR)
    private readonly matchingRequestValidator: MatchingRequestValidatorContract,
    @Inject(MATCHING_EXECUTION_SERVICE)
    private readonly matchingExecutionService: MatchingExecutionServiceContract,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async executeMatching(
    @Body() body: MatchingRequestDto,
  ): Promise<MatchingResponseDto> {
    this.matchingRequestValidator.validate(body);

    const result = await this.matchingExecutionService.execute(body);

    return MatchingResponseDto.fromApplication(result);
  }
}

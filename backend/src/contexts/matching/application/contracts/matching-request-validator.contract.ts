import type { MatchingRequestDto } from '../dto/matching-request.dto';

export interface MatchingRequestValidatorContract {
  validate(request: MatchingRequestDto): void;
}

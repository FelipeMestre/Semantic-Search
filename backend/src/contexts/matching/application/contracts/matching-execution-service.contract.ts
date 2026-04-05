import type { MatchingRequestDto } from '../dto/matching-request.dto';
import type { MatchingResultDto } from '../dto/matching-result.dto';

export interface MatchingExecutionServiceContract {
  execute(request: MatchingRequestDto): Promise<MatchingResultDto>;
}

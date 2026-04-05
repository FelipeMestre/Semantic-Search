import { Module } from '@nestjs/common';
import {
  MATCHING_EXECUTION_SERVICE,
  MATCHING_REQUEST_VALIDATOR,
} from './matching.constants';
import { MatchingExecutionService } from './application/services/matching-execution.service';
import { MatchingRequestValidatorService } from './application/services/matching-request-validator.service';
import { BriefTopicExtractionService } from './domain/services/brief-topic-extraction.service';
import { MatchExplanationService } from './domain/services/match-explanation.service';
import { MatchingRankingService } from './domain/services/matching-ranking.service';
import { MatchingController } from './presentation/http/controllers/matching.controller';

@Module({
  controllers: [MatchingController],
  providers: [
    MatchingExecutionService,
    MatchingRequestValidatorService,
    MatchingRankingService,
    BriefTopicExtractionService,
    MatchExplanationService,
    {
      provide: MATCHING_EXECUTION_SERVICE,
      useExisting: MatchingExecutionService,
    },
    {
      provide: MATCHING_REQUEST_VALIDATOR,
      useExisting: MatchingRequestValidatorService,
    },
  ],
})
export class MatchingModule {}

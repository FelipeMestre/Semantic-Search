import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/infrastructure/database/database.module';
import {
  MATCHING_EXECUTION_SERVICE,
  MATCHING_REQUEST_VALIDATOR,
} from './matching.constants';
import { MatchingExecutionService } from './application/services/matching-execution.service';
import { MatchingRequestValidatorService } from './application/services/matching-request-validator.service';
import { MatchExplanationService } from './domain/services/match-explanation.service';
import { MatchingRankingService } from './domain/services/matching-ranking.service';
import { MatchingController } from './presentation/http/controllers/matching.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [MatchingController],
  providers: [
    MatchingExecutionService,
    MatchingRequestValidatorService,
    MatchingRankingService,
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

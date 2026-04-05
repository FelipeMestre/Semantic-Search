import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/infrastructure/database/database.module';
import { CONVERSATION_SERVICE } from './conversations.constants';
import { ConversationService } from './application/services/conversation.service';
import { ConversationsController } from './presentation/http/controllers/conversations.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [ConversationsController],
  providers: [
    ConversationService,
    {
      provide: CONVERSATION_SERVICE,
      useExisting: ConversationService,
    },
  ],
})
export class ConversationsModule {}

import type { ConversationFilters } from '../../domain/entities/conversation.entity';

export class CreateConversationRequestDto {
  title?: string;
  prompt?: string;
  filters?: ConversationFilters;
}

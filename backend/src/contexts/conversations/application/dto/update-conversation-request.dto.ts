import type { ConversationFilters } from '../../domain/entities/conversation.entity';

export class UpdateConversationRequestDto {
  title?: string;
  status?: string;
  prompt?: string;
  filters?: ConversationFilters;
  resultSnapshot?: unknown;
}

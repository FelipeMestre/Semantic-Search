import type { Conversation } from '../../domain/entities/conversation.entity';
import type { CreateConversationRequestDto } from '../dto/create-conversation-request.dto';
import type { UpdateConversationRequestDto } from '../dto/update-conversation-request.dto';

export interface ConversationListResult {
  conversations: Conversation[];
  total: number;
}

export interface ConversationServiceContract {
  createConversation(
    request: CreateConversationRequestDto,
  ): Promise<Conversation>;
  getConversation(conversationId: string): Promise<Conversation>;
  listConversations(
    limit?: number,
    offset?: number,
  ): Promise<ConversationListResult>;
  updateConversation(
    conversationId: string,
    request: UpdateConversationRequestDto,
  ): Promise<Conversation>;
}

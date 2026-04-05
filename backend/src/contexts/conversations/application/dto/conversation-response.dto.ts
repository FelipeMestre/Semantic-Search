import type {
  Conversation,
  ConversationFilters,
} from '../../domain/entities/conversation.entity';

export class ConversationResponseDto {
  constructor(
    public readonly id: string,
    public readonly title: string | null,
    public readonly status: string,
    public readonly prompt: string | null,
    public readonly filters: ConversationFilters,
    public readonly refinements: string[],
    public readonly resultSnapshot: unknown | null,
    public readonly createdAt: string,
    public readonly updatedAt: string,
  ) {}

  static fromDomain(conversation: Conversation): ConversationResponseDto {
    return new ConversationResponseDto(
      conversation.id,
      conversation.title,
      conversation.status,
      conversation.prompt,
      conversation.filters,
      conversation.refinements,
      conversation.resultSnapshot,
      conversation.createdAt.toISOString(),
      conversation.updatedAt.toISOString(),
    );
  }
}

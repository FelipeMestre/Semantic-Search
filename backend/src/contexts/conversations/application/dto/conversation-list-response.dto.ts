import type { ConversationListResult } from '../contracts/conversation-service.contract';
import { ConversationResponseDto } from './conversation-response.dto';

export class ConversationListResponseDto {
  constructor(
    public readonly conversations: ConversationResponseDto[],
    public readonly total: number,
  ) {}

  static fromDomain(
    result: ConversationListResult,
  ): ConversationListResponseDto {
    return new ConversationListResponseDto(
      result.conversations.map((conversation) =>
        ConversationResponseDto.fromDomain(conversation),
      ),
      result.total,
    );
  }
}

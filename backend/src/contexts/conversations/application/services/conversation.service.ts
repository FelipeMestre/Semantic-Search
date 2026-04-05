import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PERSISTED_CONVERSATION_REPOSITORY } from '../../../../shared/infrastructure/database/database.constants';
import type {
  PersistedConversation,
  PersistedConversationRepositoryContract,
} from '../../../../shared/infrastructure/database/contracts/persisted-conversation-repository.contract';
import {
  Conversation,
  type ConversationFilters,
} from '../../domain/entities/conversation.entity';
import { CONVERSATION_ERROR_MESSAGES } from '../../conversations.constants';
import type {
  ConversationListResult,
  ConversationServiceContract,
} from '../contracts/conversation-service.contract';
import type { CreateConversationRequestDto } from '../dto/create-conversation-request.dto';
import type { UpdateConversationRequestDto } from '../dto/update-conversation-request.dto';

@Injectable()
export class ConversationService implements ConversationServiceContract {
  constructor(
    @Inject(PERSISTED_CONVERSATION_REPOSITORY)
    private readonly conversationRepository: PersistedConversationRepositoryContract,
  ) {}

  async createConversation(
    request: CreateConversationRequestDto,
  ): Promise<Conversation> {
    const persisted = await this.conversationRepository.save({
      title: request.title ?? null,
      status: 'draft',
      prompt: request.prompt ?? null,
      filters: (request.filters as Record<string, unknown>) ?? {},
      refinements: [],
      resultSnapshot: null,
      userId: null,
    });

    return this.toDomain(persisted);
  }

  async getConversation(conversationId: string): Promise<Conversation> {
    const persisted =
      await this.conversationRepository.findById(conversationId);

    if (!persisted) {
      throw new NotFoundException(CONVERSATION_ERROR_MESSAGES.NOT_FOUND);
    }

    return this.toDomain(persisted);
  }

  async listConversations(
    limit?: number,
    offset?: number,
  ): Promise<ConversationListResult> {
    const [conversations, total] = await Promise.all([
      this.conversationRepository.findAllOrderedByDate(limit, offset),
      this.conversationRepository.countAll(),
    ]);

    return {
      conversations: conversations.map((conversation) =>
        this.toDomain(conversation),
      ),
      total,
    };
  }

  async updateConversation(
    conversationId: string,
    request: UpdateConversationRequestDto,
  ): Promise<Conversation> {
    const existing =
      await this.conversationRepository.findById(conversationId);

    if (!existing) {
      throw new NotFoundException(CONVERSATION_ERROR_MESSAGES.NOT_FOUND);
    }

    const updated = await this.conversationRepository.save({
      ...existing,
      ...(request.title !== undefined && { title: request.title }),
      ...(request.status !== undefined && { status: request.status }),
      ...(request.prompt !== undefined && { prompt: request.prompt }),
      ...(request.filters !== undefined && {
        filters: request.filters as Record<string, unknown>,
      }),
      ...(request.resultSnapshot !== undefined && {
        resultSnapshot: request.resultSnapshot,
      }),
    });

    return this.toDomain(updated);
  }

  private toDomain(persisted: PersistedConversation): Conversation {
    return new Conversation(
      persisted.id!,
      persisted.title,
      persisted.status,
      persisted.prompt,
      (persisted.filters as ConversationFilters) ?? {},
      persisted.refinements ?? [],
      persisted.resultSnapshot,
      persisted.userId,
      persisted.createdAt!,
      persisted.updatedAt!,
    );
  }
}

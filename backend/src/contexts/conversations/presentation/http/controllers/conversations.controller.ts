import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  CONVERSATIONS_HTTP_ROUTES,
  CONVERSATION_DEFAULT_LIST_LIMIT,
  CONVERSATION_SERVICE,
} from '../../../conversations.constants';
import type { ConversationServiceContract } from '../../../application/contracts/conversation-service.contract';
import { CreateConversationRequestDto } from '../../../application/dto/create-conversation-request.dto';
import { UpdateConversationRequestDto } from '../../../application/dto/update-conversation-request.dto';
import { ConversationResponseDto } from '../../../application/dto/conversation-response.dto';
import { ConversationListResponseDto } from '../../../application/dto/conversation-list-response.dto';

@Controller(CONVERSATIONS_HTTP_ROUTES.ROOT)
export class ConversationsController {
  constructor(
    @Inject(CONVERSATION_SERVICE)
    private readonly conversationService: ConversationServiceContract,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createConversation(
    @Body() body: CreateConversationRequestDto,
  ): Promise<ConversationResponseDto> {
    const conversation =
      await this.conversationService.createConversation(body);

    return ConversationResponseDto.fromDomain(conversation);
  }

  @Get(':id')
  async getConversation(
    @Param('id') id: string,
  ): Promise<ConversationResponseDto> {
    const conversation = await this.conversationService.getConversation(id);

    return ConversationResponseDto.fromDomain(conversation);
  }

  @Get()
  async listConversations(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ConversationListResponseDto> {
    const parsedLimit =
      limit !== undefined ? Number(limit) : CONVERSATION_DEFAULT_LIST_LIMIT;
    const parsedOffset = offset !== undefined ? Number(offset) : 0;

    const result = await this.conversationService.listConversations(
      parsedLimit,
      parsedOffset,
    );

    return ConversationListResponseDto.fromDomain(result);
  }

  @Patch(':id')
  async updateConversation(
    @Param('id') id: string,
    @Body() body: UpdateConversationRequestDto,
  ): Promise<ConversationResponseDto> {
    const conversation = await this.conversationService.updateConversation(
      id,
      body,
    );

    return ConversationResponseDto.fromDomain(conversation);
  }
}

export const CONVERSATION_SERVICE_TOKEN_DESCRIPTION = 'CONVERSATION_SERVICE';
export const CONVERSATION_SERVICE = Symbol(
  CONVERSATION_SERVICE_TOKEN_DESCRIPTION,
);

export const CONVERSATIONS_HTTP_ROUTES = {
  ROOT: 'conversations',
} as const;

export const CONVERSATION_STATUSES = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  COMPLETED: 'completed',
} as const;

export type ConversationStatus =
  (typeof CONVERSATION_STATUSES)[keyof typeof CONVERSATION_STATUSES];

export const CONVERSATION_DEFAULT_LIST_LIMIT = 20;

export const CONVERSATION_ERROR_MESSAGES = {
  NOT_FOUND: 'Conversation not found',
} as const;

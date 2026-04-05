import type {
  ConversationResponse,
  ConversationListResponse,
  CreateConversationRequest,
  UpdateConversationRequest,
} from '@/types/conversation';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3300';

const CONVERSATIONS_ENDPOINT = `${API_BASE_URL}/conversations`;

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorBody = await response.text().catch(() => 'Unknown error');
    throw new Error(
      `API error ${response.status}: ${errorBody}`,
    );
  }

  return response.json() as Promise<T>;
}

export async function createConversation(
  request: CreateConversationRequest = {},
): Promise<ConversationResponse> {
  const response = await fetch(CONVERSATIONS_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  return handleResponse<ConversationResponse>(response);
}

export async function getConversation(
  conversationId: string,
): Promise<ConversationResponse> {
  const response = await fetch(
    `${CONVERSATIONS_ENDPOINT}/${conversationId}`,
  );

  return handleResponse<ConversationResponse>(response);
}

export async function listConversations(
  limit?: number,
  offset?: number,
): Promise<ConversationListResponse> {
  const params = new URLSearchParams();

  if (limit !== undefined) {
    params.set('limit', String(limit));
  }

  if (offset !== undefined) {
    params.set('offset', String(offset));
  }

  const queryString = params.toString();
  const url = queryString
    ? `${CONVERSATIONS_ENDPOINT}?${queryString}`
    : CONVERSATIONS_ENDPOINT;

  const response = await fetch(url);

  return handleResponse<ConversationListResponse>(response);
}

export async function updateConversation(
  conversationId: string,
  request: UpdateConversationRequest,
): Promise<ConversationResponse> {
  const response = await fetch(
    `${CONVERSATIONS_ENDPOINT}/${conversationId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    },
  );

  return handleResponse<ConversationResponse>(response);
}

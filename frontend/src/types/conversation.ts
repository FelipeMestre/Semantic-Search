export interface ConversationFilters {
  geography?: string[];
  outletTypes?: string[];
  dateRange?: {
    from?: string;
    to?: string;
  };
}

export interface ConversationResponse {
  id: string;
  title: string | null;
  status: string;
  prompt: string | null;
  filters: ConversationFilters;
  resultSnapshot: unknown | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationListResponse {
  conversations: ConversationResponse[];
  total: number;
}

export interface CreateConversationRequest {
  title?: string;
  prompt?: string;
  filters?: ConversationFilters;
}

export interface UpdateConversationRequest {
  title?: string;
  status?: string;
  prompt?: string;
  filters?: ConversationFilters;
  resultSnapshot?: unknown;
}

export interface ConversationDraft {
  prompt: string;
  filters: ConversationFilters;
  lastSavedAt: number;
}

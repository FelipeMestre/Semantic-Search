export interface ConversationFilters {
  geography?: string[];
  outletTypes?: string[];
  dateRange?: {
    from?: string;
    to?: string;
  };
}

export class Conversation {
  constructor(
    public readonly id: string,
    public readonly title: string | null,
    public readonly status: string,
    public readonly prompt: string | null,
    public readonly filters: ConversationFilters,
    public readonly resultSnapshot: unknown | null,
    public readonly userId: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

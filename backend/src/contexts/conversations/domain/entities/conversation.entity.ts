export interface ConversationFilters {
  outletTypes?: string[];
  geographies?: string[];
  focusPublications?: string;
  competitors?: string;
}

export class Conversation {
  constructor(
    public readonly id: string,
    public readonly title: string | null,
    public readonly status: string,
    public readonly prompt: string | null,
    public readonly filters: ConversationFilters,
    public readonly refinements: string[],
    public readonly resultSnapshot: unknown | null,
    public readonly userId: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

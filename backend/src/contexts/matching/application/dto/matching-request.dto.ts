import type {
  MatchingGeography,
  MatchingOutletType,
} from '../../matching.constants';

export class MatchingRequestDto {
  conversationId?: string;
  brief!: string;
  outletTypes!: MatchingOutletType[];
  geographies!: MatchingGeography[];
  focusPublications?: string;
  competitors?: string;
  refinements?: string[];
}

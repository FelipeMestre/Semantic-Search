import type {
  MatchingGeography,
  MatchingOutletType,
} from '../../matching.constants';

export class MatchingRequestDto {
  brief!: string;
  outletTypes!: MatchingOutletType[];
  geographies!: MatchingGeography[];
  focusPublications?: string;
  competitors?: string;
}

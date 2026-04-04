export class IngestArticlesRequestDto {
  from?: string;
  to?: string;
  topics!: string[];
}

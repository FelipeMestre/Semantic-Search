export class IngestArticlesRequestDto {
  from?: string;
  to?: string;
  pageSize?: number;
  pageNumber?: number;
  topics!: string[];
}

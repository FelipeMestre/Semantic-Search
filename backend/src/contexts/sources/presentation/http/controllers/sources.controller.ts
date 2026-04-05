import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import {
  INGEST_SOURCES_REQUEST_VALIDATOR,
  SOURCES_CATALOG_SERVICE,
  SOURCES_HTTP_ROUTES,
  SOURCES_INGESTION_SERVICE,
} from '../../../sources.constants';
import type { IngestSourcesRequestValidatorContract } from '../../../application/contracts/ingest-sources-request-validator.contract';
import type { SourcesCatalogServiceContract } from '../../../application/contracts/sources-catalog-service.contract';
import type { SourcesIngestionServiceContract } from '../../../application/contracts/sources-ingestion-service.contract';
import { CategoryCatalogItemDto } from '../../../application/dto/category-catalog-item.dto';
import { CountryCatalogItemDto } from '../../../application/dto/country-catalog-item.dto';
import { IngestSourcesRequestDto } from '../../../application/dto/ingest-sources-request.dto';
import { IngestSourcesResponseDto } from '../../../application/dto/ingest-sources-response.dto';

@Controller(SOURCES_HTTP_ROUTES.ROOT)
export class SourcesController {
  constructor(
    @Inject(INGEST_SOURCES_REQUEST_VALIDATOR)
    private readonly ingestSourcesRequestValidator: IngestSourcesRequestValidatorContract,
    @Inject(SOURCES_INGESTION_SERVICE)
    private readonly sourcesIngestionService: SourcesIngestionServiceContract,
    @Inject(SOURCES_CATALOG_SERVICE)
    private readonly sourcesCatalogService: SourcesCatalogServiceContract,
  ) {}

  @Post(SOURCES_HTTP_ROUTES.INGEST)
  @HttpCode(HttpStatus.OK)
  async ingestSources(
    @Body() body: IngestSourcesRequestDto,
  ): Promise<IngestSourcesResponseDto> {
    const request = body ?? new IngestSourcesRequestDto();

    this.ingestSourcesRequestValidator.validate(request);

    const result = await this.sourcesIngestionService.ingestSources(request);

    return IngestSourcesResponseDto.fromApplication(result);
  }

  @Get(SOURCES_HTTP_ROUTES.CATEGORIES)
  async listCategories(): Promise<CategoryCatalogItemDto[]> {
    return this.sourcesCatalogService.listCategories();
  }

  @Get(SOURCES_HTTP_ROUTES.COUNTRIES)
  async listCountries(): Promise<CountryCatalogItemDto[]> {
    return this.sourcesCatalogService.listCountries();
  }
}

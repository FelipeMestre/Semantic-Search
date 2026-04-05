import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import {
  ARTICLES_HTTP_ROUTES,
  ARTICLE_INGESTION_SERVICE,
  INGEST_ARTICLES_REQUEST_VALIDATOR,
} from '../../../articles.constants';
import type { ArticleIngestionServiceContract } from '../../../application/contracts/article-ingestion-service.contract';
import type { IngestArticlesRequestValidatorContract } from '../../../application/contracts/ingest-articles-request-validator.contract';
import { IngestArticlesRequestDto } from '../../../application/dto/ingest-articles-request.dto';
import { IngestArticlesResponseDto } from '../../../application/dto/ingest-articles-response.dto';

@Controller(ARTICLES_HTTP_ROUTES.ROOT)
export class ArticlesController {
  constructor(
    @Inject(INGEST_ARTICLES_REQUEST_VALIDATOR)
    private readonly ingestArticlesRequestValidator: IngestArticlesRequestValidatorContract,
    @Inject(ARTICLE_INGESTION_SERVICE)
    private readonly articleIngestionService: ArticleIngestionServiceContract,
  ) {}

  @Post(ARTICLES_HTTP_ROUTES.INGEST)
  @HttpCode(HttpStatus.OK)
  async ingestArticles(
    @Body() body: IngestArticlesRequestDto,
  ): Promise<IngestArticlesResponseDto> {
    this.ingestArticlesRequestValidator.validate(body);

    const result = await this.articleIngestionService.ingestArticles(body);

    return IngestArticlesResponseDto.fromDomain({
      from: body.from,
      to: body.to,
      pageSize: body.pageSize,
      pageNumber: body.pageNumber,
      topics: body.topics,
      result,
    });
  }
}

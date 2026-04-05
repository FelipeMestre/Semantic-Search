import { Inject, Injectable } from '@nestjs/common';
import { ARTICLE_INGESTION_ORCHESTRATOR } from '../../articles.constants';
import { PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY } from '../../../../shared/infrastructure/database/database.constants';
import type { PersistedMediaOutletSourceRepositoryContract } from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-source-repository.contract';
import type { ArticleIngestionOrchestratorContract } from '../contracts/article-ingestion-orchestrator.contract';
import type { ArticleIngestionServiceContract } from '../contracts/article-ingestion-service.contract';
import type { IngestArticlesRequestDto } from '../dto/ingest-articles-request.dto';
import type { IngestArticlesResultDto } from '../dto/ingest-articles-result.dto';

@Injectable()
export class ArticleIngestionService implements ArticleIngestionServiceContract {
  constructor(
    @Inject(ARTICLE_INGESTION_ORCHESTRATOR)
    private readonly articleIngestionOrchestrator: ArticleIngestionOrchestratorContract,
    @Inject(PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY)
    private readonly persistedMediaOutletSourceRepository: PersistedMediaOutletSourceRepositoryContract,
  ) {}

  async ingestArticles(
    request: IngestArticlesRequestDto,
  ): Promise<IngestArticlesResultDto> {
    const domains = await this.loadDomains();

    return this.articleIngestionOrchestrator.ingestArticles({
      request,
      domains,
    });
  }

  private async loadDomains(): Promise<string[]> {
    const normalizedDomains =
      await this.persistedMediaOutletSourceRepository.listNormalizedDomains();

    return Array.from(
      new Set(
        normalizedDomains.filter(
          (normalizedDomain) => normalizedDomain.trim().length > 0,
        ),
      ),
    );
  }
}

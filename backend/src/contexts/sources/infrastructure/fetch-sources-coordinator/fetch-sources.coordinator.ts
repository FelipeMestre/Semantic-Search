import { Inject, Injectable } from '@nestjs/common';
import { SOURCE_PROVIDERS } from '../../sources.constants';
import type {
  FetchSourcesCoordinatorContract,
  FetchSourcesCoordinatorResult,
} from '../../application/contracts/fetch-sources-coordinator.contract';
import type { SourceProvider } from '../../domain/contracts/source-provider.contract';

@Injectable()
export class FetchSourcesCoordinator implements FetchSourcesCoordinatorContract {
  constructor(
    @Inject(SOURCE_PROVIDERS)
    private readonly sourceProviders: SourceProvider[],
  ) {}

  async fetchSources(params: {
    providers?: string[];
    filters: {
      category?: string;
      country?: string;
    };
  }): Promise<FetchSourcesCoordinatorResult> {
    const selectedProviders =
      params.providers && params.providers.length > 0
        ? this.sourceProviders.filter((provider) =>
            params.providers?.includes(provider.name),
          )
        : this.sourceProviders;

    const providerResults = await Promise.all(
      selectedProviders.map((provider) =>
        provider.fetchSources(params.filters),
      ),
    );

    return {
      providerResults,
    };
  }
}

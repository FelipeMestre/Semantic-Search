import { Inject, Injectable } from '@nestjs/common';
import {
  PERSISTED_MEDIA_OUTLET_OUTLET_TYPE_REPOSITORY,
  PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY,
} from '../../../../shared/infrastructure/database/database.constants';
import type { PersistedMediaOutletOutletTypeRepositoryContract } from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-outlet-type-repository.contract';
import type { PersistedMediaOutletSourceRepositoryContract } from '../../../../shared/infrastructure/database/contracts/persisted-media-outlet-source-repository.contract';
import { normalizeCategorySlug } from '../../../../shared/utils/outlet-normalization.util';
import type { MediaOutletMetadataServiceContract } from '../contracts/media-outlet-metadata-service.contract';

@Injectable()
export class MediaOutletMetadataService
  implements MediaOutletMetadataServiceContract
{
  constructor(
    @Inject(PERSISTED_MEDIA_OUTLET_OUTLET_TYPE_REPOSITORY)
    private readonly persistedMediaOutletOutletTypeRepository: PersistedMediaOutletOutletTypeRepositoryContract,
    @Inject(PERSISTED_MEDIA_OUTLET_SOURCE_REPOSITORY)
    private readonly persistedMediaOutletSourceRepository: PersistedMediaOutletSourceRepositoryContract,
  ) {}

  async loadOutletTypesMap(
    mediaOutletIds: string[],
  ): Promise<Map<string, string[]>> {
    const outletTypeLinks =
      await this.persistedMediaOutletOutletTypeRepository.findByMediaOutletIds(
        mediaOutletIds,
      );

    return outletTypeLinks.reduce((map, relation) => {
      const outletId = relation.mediaOutlet.id as string;
      const outletTypes = map.get(outletId) ?? [];
      outletTypes.push(relation.outletType.slug);
      map.set(outletId, Array.from(new Set(outletTypes)));
      return map;
    }, new Map<string, string[]>());
  }

  async loadTopicsMap(
    mediaOutletIds: string[],
  ): Promise<Map<string, string[]>> {
    const sourceRecords =
      await this.persistedMediaOutletSourceRepository.findByMediaOutletIds(
        mediaOutletIds,
      );

    return sourceRecords.reduce((map, sourceRecord) => {
      const outletId = sourceRecord.mediaOutlet.id as string;
      const normalizedTopic = normalizeCategorySlug(sourceRecord.rawCategory);

      if (!normalizedTopic) {
        return map;
      }

      const topics = map.get(outletId) ?? [];
      topics.push(normalizedTopic);
      map.set(outletId, Array.from(new Set(topics)));
      return map;
    }, new Map<string, string[]>());
  }
}

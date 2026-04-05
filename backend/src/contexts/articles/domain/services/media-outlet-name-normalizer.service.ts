import { Injectable } from '@nestjs/common';
import { normalizeOutletName } from '../../../../shared/utils/outlet-normalization.util';
import type { MediaOutletNameNormalizerContract } from '../contracts/media-outlet-name-normalizer.contract';

@Injectable()
export class MediaOutletNameNormalizer implements MediaOutletNameNormalizerContract {
  normalize(name: string | null | undefined): string | null {
    return normalizeOutletName(name);
  }
}

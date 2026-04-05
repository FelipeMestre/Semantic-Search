import { Injectable } from '@nestjs/common';
import type { ArticleIndexabilityValidatorContract } from '../contracts/article-indexability-validator.contract';

@Injectable()
export class ArticleIndexabilityValidator
  implements ArticleIndexabilityValidatorContract
{
  isIndexable(outletTypes: string[], topics: string[]): boolean {
    return outletTypes.length > 0 && topics.length > 0;
  }
}

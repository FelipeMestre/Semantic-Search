import { Injectable } from '@nestjs/common';
import { extractTopicsFromText } from '../../../../shared/utils/topic-extraction.util';

@Injectable()
export class BriefTopicExtractionService {
  extractTopics(brief: string): string[] {
    return extractTopicsFromText([brief]);
  }
}

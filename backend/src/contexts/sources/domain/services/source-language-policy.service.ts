import { Injectable } from '@nestjs/common';
import { SOURCES_LANGUAGE } from '../../sources.constants';
import { Source } from '../entities/source.entity';

@Injectable()
export class SourceLanguagePolicyService {
  isSupported(source: Source): boolean {
    return source.language.trim().toLowerCase() === SOURCES_LANGUAGE.ENGLISH;
  }
}

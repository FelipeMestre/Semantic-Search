import { InternalServerErrorException } from '@nestjs/common';
import {
  NEWSAPI_ENVIRONMENT_VARIABLES,
  NEWSAPI_ERROR_MESSAGES,
} from '../../../articles.constants';

export function getNewsApiApiKey(): string {
  const apiKey = process.env[NEWSAPI_ENVIRONMENT_VARIABLES.API_KEY];

  if (!apiKey) {
    throw new InternalServerErrorException(
      NEWSAPI_ERROR_MESSAGES.MISSING_API_KEY,
    );
  }

  return apiKey;
}

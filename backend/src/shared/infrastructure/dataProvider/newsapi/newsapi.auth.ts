import {
  NEWSAPI_ENVIRONMENT_VARIABLES,
  NEWSAPI_ERROR_MESSAGES,
} from './newsapi.constants';

export function getNewsApiApiKey(): string {
  const apiKey = process.env[NEWSAPI_ENVIRONMENT_VARIABLES.API_KEY]?.trim();

  if (!apiKey) {
    throw new Error(NEWSAPI_ERROR_MESSAGES.MISSING_API_KEY);
  }

  return apiKey;
}

import "server-only";

import type {
  SourceCategoryApiDto,
  SourcesHttpClient,
} from "../lib/sources-contracts";
import { resolveApiBaseUrl } from "./api-base-url";
import {
  normalizeBackendError,
  BackendHttpError,
} from "./http-errors";

function buildSourcesCategoriesUrl() {
  return new URL("/sources/categories", resolveApiBaseUrl()).toString();
}

export class FetchSourcesHttpClient implements SourcesHttpClient {
  async listCategories(): Promise<SourceCategoryApiDto[]> {
    const response = await fetch(buildSourcesCategoriesUrl(), {
      method: "GET",
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => null)) as unknown;

    if (!response.ok) {
      throw new BackendHttpError(
        normalizeBackendError(payload) ?? "Unable to load outlet categories.",
        response.status,
      );
    }

    return Array.isArray(payload) ? (payload as SourceCategoryApiDto[]) : [];
  }
}

export function createSourcesHttpClient(): SourcesHttpClient {
  return new FetchSourcesHttpClient();
}

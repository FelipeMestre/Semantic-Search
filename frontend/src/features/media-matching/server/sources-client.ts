import "server-only";

import type {
  SourceCategoryApiDto,
  SourcesHttpClient,
} from "../lib/sources-contracts";
import { resolveApiBaseUrl } from "./api-base-url";

function buildSourcesCategoriesUrl() {
  return new URL("/sources/categories", resolveApiBaseUrl()).toString();
}

function normalizeBackendError(payload: unknown) {
  if (typeof payload === "object" && payload !== null) {
    const candidate = payload as { message?: unknown; error?: unknown };

    if (typeof candidate.message === "string") {
      return candidate.message;
    }

    if (Array.isArray(candidate.message)) {
      return candidate.message
        .filter((item) => typeof item === "string")
        .join(" · ");
    }

    if (typeof candidate.error === "string") {
      return candidate.error;
    }
  }

  return null;
}

class BackendSourcesError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "BackendSourcesError";
  }
}

export class FetchSourcesHttpClient implements SourcesHttpClient {
  async listCategories(): Promise<SourceCategoryApiDto[]> {
    const response = await fetch(buildSourcesCategoriesUrl(), {
      method: "GET",
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => null)) as unknown;

    if (!response.ok) {
      throw new BackendSourcesError(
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

export function isBackendSourcesError(
  error: unknown,
): error is BackendSourcesError {
  return error instanceof BackendSourcesError;
}

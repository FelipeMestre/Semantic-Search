import "server-only";

import type {
  MatchingHttpClient,
  MatchingResponseApiDto,
} from "@/features/media-matching/lib/matching-contracts";
import type { MatchingSearchInput } from "@/features/media-matching/lib/types";

function resolveMatchingApiBaseUrl() {
  return (
    process.env.API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:3300"
  );
}

function buildMatchingUrl() {
  const baseUrl = resolveMatchingApiBaseUrl();
  return new URL("/matching", baseUrl).toString();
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

class BackendMatchingError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "BackendMatchingError";
  }
}

export class FetchMatchingHttpClient implements MatchingHttpClient {
  async search(input: MatchingSearchInput): Promise<MatchingResponseApiDto> {
    const response = await fetch(buildMatchingUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify(input),
    });

    const payload = (await response.json().catch(() => null)) as unknown;

    if (!response.ok) {
      throw new BackendMatchingError(
        normalizeBackendError(payload) ?? "Matching search failed.",
        response.status,
      );
    }

    return payload as MatchingResponseApiDto;
  }
}

export function createMatchingHttpClient(): MatchingHttpClient {
  return new FetchMatchingHttpClient();
}

export function isBackendMatchingError(
  error: unknown,
): error is BackendMatchingError {
  return error instanceof BackendMatchingError;
}

import "server-only";

import type {
  MatchingHttpClient,
  MatchingResponseApiDto,
} from "@/features/media-matching/lib/matching-contracts";
import type { MatchingSearchInput } from "@/features/media-matching/lib/types";
import { resolveApiBaseUrl } from "./api-base-url";
import {
  normalizeBackendError,
  BackendHttpError,
} from "./http-errors";

function buildMatchingUrl() {
  return new URL("/matching", resolveApiBaseUrl()).toString();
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
      throw new BackendHttpError(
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

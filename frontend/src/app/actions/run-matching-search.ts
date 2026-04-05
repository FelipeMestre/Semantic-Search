"use server";

import type { MatchingSearchActionResult } from "@/features/media-matching/lib/matching-contracts";
import { mapMatchingResponseToPayload } from "@/features/media-matching/lib/matching-mappers";
import type { MatchingSearchInput } from "@/features/media-matching/lib/types";
import { createMatchingHttpClient } from "@/features/media-matching/server/matching-client";
import { isBackendHttpError } from "@/features/media-matching/server/http-errors";

export async function runMatchingSearchAction(
  input: MatchingSearchInput,
): Promise<MatchingSearchActionResult> {
  try {
    const client = createMatchingHttpClient();
    const response = await client.search(input);

    return {
      status: "success",
      data: mapMatchingResponseToPayload(response),
    };
  } catch (error) {
    if (isBackendHttpError(error)) {
      return {
        status: "error",
        code: "backend",
        message: error.message,
      };
    }

    if (error instanceof TypeError) {
      return {
        status: "error",
        code: "network",
        message:
          "Unable to reach the matching service. Confirm the backend is running and API_URL/NEXT_PUBLIC_API_URL points to it.",
      };
    }

    return {
      status: "error",
      code: "unknown",
      message: "Unexpected error while searching for reporters.",
    };
  }
}

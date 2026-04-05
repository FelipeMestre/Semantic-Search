import "server-only";

export function normalizeBackendError(payload: unknown) {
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

export class BackendHttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "BackendHttpError";
  }
}

export function isBackendHttpError(
  error: unknown,
): error is BackendHttpError {
  return error instanceof BackendHttpError;
}

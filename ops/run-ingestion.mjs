import { readFile } from "node:fs/promises";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://backend:3300";
const INGESTION_PLAN_PATH =
  process.env.INGESTION_PLAN_PATH ?? "/app/ops/ingestion-plan.json";
const SOURCES_DELAY_MS = Number(process.env.SOURCES_DELAY_MS ?? 250);
const ARTICLES_DELAY_MS = Number(process.env.ARTICLES_DELAY_MS ?? 400);
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS ?? 20000);
const BACKEND_WAIT_TIMEOUT_MS = Number(
  process.env.BACKEND_WAIT_TIMEOUT_MS ?? 180000,
);
const BACKEND_POLL_INTERVAL_MS = Number(
  process.env.BACKEND_POLL_INTERVAL_MS ?? 3000,
);
const MAX_RETRIES = Number(process.env.INGESTION_MAX_RETRIES ?? 2);

function log(level, event, metadata = {}) {
  console[level](
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      event,
      metadata,
    }),
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toIsoDate(daysOffset) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

function isRetryableStatus(status) {
  return status === 429 || status >= 500;
}

async function parseJsonSafely(response) {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function waitForBackend() {
  const startedAt = Date.now();

  while (Date.now() - startedAt < BACKEND_WAIT_TIMEOUT_MS) {
    try {
      const response = await fetch(`${API_BASE_URL}/`, {
        method: "GET",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (response.ok) {
        log("info", "backend-ready", {
          apiBaseUrl: API_BASE_URL,
          elapsedMs: Date.now() - startedAt,
        });
        return;
      }

      log("warn", "backend-not-ready", {
        apiBaseUrl: API_BASE_URL,
        status: response.status,
      });
    } catch (error) {
      log("warn", "backend-not-ready", {
        apiBaseUrl: API_BASE_URL,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    await sleep(BACKEND_POLL_INTERVAL_MS);
  }

  throw new Error(
    `Backend did not become ready within ${BACKEND_WAIT_TIMEOUT_MS}ms.`,
  );
}

async function postJson(path, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const payload = await parseJsonSafely(response);

  return {
    ok: response.ok,
    status: response.status,
    payload,
  };
}

async function executeWithRetries({ phase, requestMetadata, path, body }) {
  let attempt = 0;

  while (attempt <= MAX_RETRIES) {
    try {
      const response = await postJson(path, body);

      if (response.ok) {
        log("info", `${phase}-request-succeeded`, {
          ...requestMetadata,
          path,
          attempt: attempt + 1,
          status: response.status,
        });

        return {
          success: true,
          status: response.status,
          payload: response.payload,
        };
      }

      const failureMetadata = {
        ...requestMetadata,
        path,
        attempt: attempt + 1,
        status: response.status,
        payload: response.payload,
      };

      if (attempt < MAX_RETRIES && isRetryableStatus(response.status)) {
        log("warn", `${phase}-request-retrying`, failureMetadata);
        await sleep(500 * (attempt + 1));
        attempt += 1;
        continue;
      }

      log("error", `${phase}-request-failed`, failureMetadata);
      return {
        success: false,
        status: response.status,
        payload: response.payload,
      };
    } catch (error) {
      const failureMetadata = {
        ...requestMetadata,
        path,
        attempt: attempt + 1,
        error: error instanceof Error ? error.message : String(error),
      };

      if (attempt < MAX_RETRIES) {
        log("warn", `${phase}-request-retrying`, failureMetadata);
        await sleep(500 * (attempt + 1));
        attempt += 1;
        continue;
      }

      log("error", `${phase}-request-failed`, failureMetadata);
      return {
        success: false,
        status: null,
        payload: failureMetadata.error,
      };
    }
  }

  return {
    success: false,
    status: null,
    payload: "Retry loop exited unexpectedly.",
  };
}

function validatePlan(plan) {
  if (
    !plan ||
    !Array.isArray(plan.countries) ||
    !Array.isArray(plan.categories) ||
    !Array.isArray(plan.briefs)
  ) {
    throw new Error("Invalid ingestion plan structure.");
  }

  for (const brief of plan.briefs) {
    if (
      !brief ||
      typeof brief.id !== "string" ||
      !brief.id.trim() ||
      !Array.isArray(brief.topics)
    ) {
      throw new Error("Each brief must have an id and topics array.");
    }
  }
}

async function loadPlan() {
  const raw = await readFile(INGESTION_PLAN_PATH, "utf8");
  const plan = JSON.parse(raw);
  validatePlan(plan);
  return plan;
}

function splitTopicsIntoHalves(topics) {
  if (!Array.isArray(topics) || topics.length === 0) {
    return [];
  }

  if (topics.length === 1) {
    return [topics];
  }

  const midpoint = Math.ceil(topics.length / 2);

  return [topics.slice(0, midpoint), topics.slice(midpoint)].filter(
    (batch) => batch.length > 0,
  );
}

function splitCategoriesIntoHalves(categories) {
  return splitTopicsIntoHalves(categories);
}

async function runSourcesIngestion(plan, summary) {
  const categoryBatches = splitCategoriesIntoHalves(plan.categories);

  for (const country of plan.countries) {
    for (const [batchIndex, categories] of categoryBatches.entries()) {
      summary.totalRequests += 1;
      summary.sourcesRequests += 1;

      const result = await executeWithRetries({
        phase: "sources",
        requestMetadata: {
          country,
          batchNumber: batchIndex + 1,
          batchCount: categoryBatches.length,
          categories,
          categoriesCount: categories.length,
        },
        path: "/sources/ingest",
        body: {
          providers: ["newsapi"],
          categories,
          country,
        },
      });

      if (result.success) {
        summary.successfulRequests += 1;
      } else {
        summary.failedRequests += 1;
        summary.failures.push({
          phase: "sources",
          country,
          batchNumber: batchIndex + 1,
          batchCount: categoryBatches.length,
          categories,
          status: result.status,
        });
      }

      await sleep(SOURCES_DELAY_MS);
    }
  }
}

async function runArticlesIngestion(plan, summary) {
  const from = toIsoDate(-7);
  const to = toIsoDate(0);

  for (const brief of plan.briefs) {
    const topicBatches = splitTopicsIntoHalves(brief.topics);

    for (const [batchIndex, topics] of topicBatches.entries()) {
      summary.totalRequests += 1;
      summary.articlesRequests += 1;

      const result = await executeWithRetries({
        phase: "articles",
        requestMetadata: {
          briefId: brief.id,
          batchNumber: batchIndex + 1,
          batchCount: topicBatches.length,
          topics,
          topicsCount: topics.length,
          from,
          to,
        },
        path: "/articles/ingest",
        body: {
          from,
          to,
          pageSize: 100,
          pageNumber: 1,
          topics,
        },
      });

      if (result.success) {
        summary.successfulRequests += 1;
      } else {
        summary.failedRequests += 1;
        summary.failures.push({
          phase: "articles",
          briefId: brief.id,
          batchNumber: batchIndex + 1,
          batchCount: topicBatches.length,
          topics,
          status: result.status,
        });
      }

      await sleep(ARTICLES_DELAY_MS);
    }
  }
}

async function main() {
  const summary = {
    totalRequests: 0,
    sourcesRequests: 0,
    articlesRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    failures: [],
  };

  log("info", "ingestion-runner-started", {
    apiBaseUrl: API_BASE_URL,
    planPath: INGESTION_PLAN_PATH,
  });

  await waitForBackend();

  const plan = await loadPlan();

  log("info", "ingestion-plan-loaded", {
    countries: plan.countries.length,
    categories: plan.categories.length,
    briefs: plan.briefs.map((brief) => ({
      id: brief.id,
      topics: brief.topics.length,
    })),
  });

  await runSourcesIngestion(plan, summary);
  await runArticlesIngestion(plan, summary);

  log("info", "ingestion-runner-completed", {
    ...summary,
    failures: summary.failures.slice(0, 20),
  });
}

main().catch((error) => {
  log("error", "ingestion-runner-fatal", {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});

import { runMatchingSearchAction } from "./actions/run-matching-search";
import { MediaMatchingExperience } from "@/features/media-matching/MediaMatchingExperience";
import { createSourcesHttpClient } from "@/features/media-matching/server/sources-client";
import { mapSourceCategoriesToLoadResult } from "@/features/media-matching/server/sources-mappers";

async function loadOutletTypeOptions() {
  try {
    const client = createSourcesHttpClient();
    const categories = await client.listCategories();
    const result = mapSourceCategoriesToLoadResult(categories);

    if (result.options.length === 0) {
      return {
        options: [],
        error:
          "No outlet categories are available yet. Run the sources ingest flow first so the frontend can load live outlet filters.",
      };
    }

    return result;
  } catch {
    return {
      options: [],
      error:
        "Unable to load outlet categories from the backend. Start the sources catalog service and refresh to use live outlet filters.",
    };
  }
}

interface HomeProps {
  searchParams: Promise<{ conversationId?: string }>;
}

export default async function Home({ searchParams }: HomeProps) {
  const resolvedSearchParams = await searchParams;
  const outletTypeOptionsResult = await loadOutletTypeOptions();

  return (
    <MediaMatchingExperience
      runMatchingSearch={runMatchingSearchAction}
      outletTypeOptions={outletTypeOptionsResult.options}
      outletTypeOptionsError={outletTypeOptionsResult.error}
      initialConversationId={resolvedSearchParams.conversationId}
    />
  );
}

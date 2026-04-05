import { runMatchingSearchAction } from "./actions/run-matching-search";
import { MediaMatchingExperience } from "@/features/media-matching/MediaMatchingExperience";

export default function Home() {
  return (
    <MediaMatchingExperience runMatchingSearch={runMatchingSearchAction} />
  );
}

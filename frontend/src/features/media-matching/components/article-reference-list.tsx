import { memo } from "react";
import type { ArticleReference } from "../lib/types";

import { Badge } from "@/components/ui/badge";
import { formatDate, formatScorePercentage } from "../lib/format";

interface ArticleReferenceListProps {
  articles: ArticleReference[];
}

export const ArticleReferenceList = memo(function ArticleReferenceList({ articles }: ArticleReferenceListProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
          Recent coverage
        </div>
        <Badge>{articles.length} articles selected</Badge>
      </div>
      <div className="space-y-3">
        {articles.map((article) => (
          <a
            key={article.id}
            href={article.href}
            target="_blank"
            rel="noreferrer"
            className="block min-w-0 max-w-full rounded-[18px] bg-surface-low px-4 py-3 transition-colors hover:bg-surface-high"
          >
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
              <p className="min-w-0 flex-1 break-words text-sm font-medium text-ink">
                {article.title}
              </p>
              <span className="shrink-0 text-[0.68rem] uppercase tracking-[0.1em] text-ink-subtle">
                {formatDate(article.publishedAt)}
              </span>
            </div>
            <div className="mt-1.5 break-words text-xs font-medium text-secondary">
              {article.outlet}
            </div>
            {article.similarityScore !== undefined ||
            article.recencyScore !== undefined ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {article.similarityScore !== undefined ? (
                  <Badge
                    tone="accent"
                    className="max-w-full whitespace-normal break-words text-center"
                  >
                    Semantic match{" "}
                    {formatScorePercentage(article.similarityScore)}
                  </Badge>
                ) : null}
                {article.recencyScore !== undefined ? (
                  <Badge
                    tone="success"
                    className="max-w-full whitespace-normal break-words text-center"
                  >
                    Recency {formatScorePercentage(article.recencyScore)}
                  </Badge>
                ) : null}
              </div>
            ) : null}
            {article.description ? (
              <p className="mt-2 break-words text-sm leading-6 text-ink-muted">
                {article.description}
              </p>
            ) : null}
            {article.topics.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {article.topics.slice(0, 4).map((topic) => (
                  <Badge
                    key={`${article.id}-${topic}`}
                    className="max-w-full whitespace-normal break-words text-center"
                  >
                    {topic}
                  </Badge>
                ))}
              </div>
            ) : null}
          </a>
        ))}
      </div>
    </div>
  );
});

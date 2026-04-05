import { memo } from "react";
import type { ReporterMatch } from "../lib/types";

import { Badge } from "@/components/ui/badge";
import { SurfaceCard } from "@/components/ui/surface-card";
import { formatCountryCode } from "../lib/geography";
import { formatOutletType } from "../lib/format";
import { ArticleReferenceList } from "./article-reference-list";

interface ReporterMatchCardProps {
  match: ReporterMatch;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((segment) => segment[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export const ReporterMatchCard = memo(function ReporterMatchCard({ match }: ReporterMatchCardProps) {
  return (
    <SurfaceCard className="w-full min-w-0 max-w-full overflow-hidden p-0">
      <div className="grid min-w-0 max-w-full gap-6 p-5 lg:p-6 xl:grid-cols-[220px,minmax(0,1fr)]">
        <div className="min-w-0 space-y-4 rounded-[22px] bg-surface-low p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--secondary),var(--tertiary))] text-base font-semibold text-white shadow-[0_14px_30px_rgba(0,83,220,0.18)]">
              {initials(match.name)}
            </div>
            <div className="min-w-0">
              <div className="break-words text-base font-semibold tracking-[-0.02em] text-ink">
                {match.name}
              </div>
              <div className="break-words text-sm text-secondary">
                {match.outlet}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              <span>Match score</span>
              <span>{match.score}%</span>
            </div>
            <div className="h-2 rounded-full bg-white">
              <div
                className="h-2 rounded-full bg-[linear-gradient(135deg,var(--secondary),var(--tertiary))]"
                style={{ width: `${match.score}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {match.outletTypes.map((outletType, index) => (
                <Badge
                  key={`${match.id}-${outletType}`}
                  tone={index === 0 ? "accent" : "neutral"}
                  className="max-w-full whitespace-normal break-words text-center"
                >
                  {formatOutletType(outletType)}
                </Badge>
              ))}
              {match.countryCode ? (
                <Badge className="max-w-full whitespace-normal break-words text-center">
                  {formatCountryCode(match.countryCode)}
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        <div className="min-w-0 max-w-full space-y-5">
          <div className="space-y-3">
            <div className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
              Why matched
            </div>
            <div className="space-y-2">
              {match.whyMatched.map((reason) => (
                <div
                  key={`${match.id}-${reason}`}
                  className="rounded-[18px] bg-surface-low px-4 py-3 text-sm leading-6 text-ink-muted break-words"
                >
                  {reason}
                </div>
              ))}
            </div>
          </div>

          {match.coveredTopics.length > 0 ? (
            <div className="space-y-3">
              <div className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                Coverage signals
              </div>
              <div className="flex flex-wrap gap-2">
                {match.coveredTopics.slice(0, 6).map((topic) => (
                  <Badge
                    key={`${match.id}-topic-${topic}`}
                    className="max-w-full whitespace-normal break-words text-center"
                  >
                    {topic}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          <ArticleReferenceList articles={match.articles} />
        </div>
      </div>
    </SurfaceCard>
  );
});

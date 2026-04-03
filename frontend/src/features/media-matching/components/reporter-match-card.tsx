import type { ReporterMatch } from "../lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SurfaceCard } from "@/components/ui/surface-card";
import { SparklesIcon } from "@/components/ui/icons";
import { formatOutletType } from "../lib/format";
import { ArticleReferenceList } from "./article-reference-list";
import { ContactInfoBlock } from "./contact-info-block";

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

export function ReporterMatchCard({ match }: ReporterMatchCardProps) {
  return (
    <SurfaceCard className="overflow-hidden p-0">
      <div className="grid gap-6 p-5 lg:grid-cols-[220px,minmax(0,1fr)] lg:p-6">
        <div className="space-y-4 rounded-[22px] bg-surface-low p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--secondary),var(--tertiary))] text-base font-semibold text-white shadow-[0_14px_30px_rgba(0,83,220,0.18)]">
              {initials(match.name)}
            </div>
            <div>
              <div className="text-base font-semibold tracking-[-0.02em] text-ink">
                {match.name}
              </div>
              <div className="text-sm text-secondary">{match.outlet}</div>
            </div>
          </div>

          <div>
            <div className="text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Beat profile
            </div>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              {match.beat}
            </p>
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
              <Badge tone="accent">{formatOutletType(match.outletType)}</Badge>
              {match.geographies.map((geography) => (
                <Badge key={`${match.id}-${geography}`}>
                  {geography.replaceAll("-", " ")}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="flex flex-col gap-4 rounded-[22px] bg-[linear-gradient(180deg,rgba(219,225,255,0.58),rgba(255,255,255,0.92))] p-5 ring-1 ring-secondary/10 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-secondary">
                <SparklesIcon className="size-4" />
                Why this match
              </div>
              <ul className="space-y-2 text-sm leading-7 text-ink-muted">
                {match.whyFit.map((reason) => (
                  <li key={reason} className="flex gap-3">
                    <span className="mt-2 size-1.5 rounded-full bg-secondary" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Button variant="primary" size="sm" className="shrink-0 self-start">
              Craft pitch
            </Button>
          </div>

          <ArticleReferenceList articles={match.articles} />
          <ContactInfoBlock contact={match.contact} />
        </div>
      </div>
    </SurfaceCard>
  );
}

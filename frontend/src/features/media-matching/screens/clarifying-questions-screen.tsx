import type {
  ClarifyingAnswers,
  Geography,
  OutletType,
  OutletTypeOption,
} from "../lib/types";

import { Button } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { SectionTitle } from "@/components/ui/section-title";
import { SurfaceCard } from "@/components/ui/surface-card";
import { TextField } from "@/components/ui/text-field";
import { ClarifyingQuestionCard } from "../components/clarifying-question-card";
import { geographyOptions } from "../lib/scenario-config";

interface ClarifyingQuestionsScreenProps {
  answers: ClarifyingAnswers;
  outletTypeOptions: readonly OutletTypeOption[];
  canSubmit: boolean;
  isSearching: boolean;
  errorMessage?: string | null;
  outletTypeOptionsError?: string | null;
  showStaleNotice: boolean;
  onToggleOutletType: (value: OutletType) => void;
  onToggleGeography: (value: Geography) => void;
  onFocusPublicationsChange: (value: string) => void;
  onCompetitorsChange: (value: string) => void;
  onSubmit: () => void;
}

export function ClarifyingQuestionsScreen({
  answers,
  outletTypeOptions,
  canSubmit,
  isSearching,
  errorMessage,
  outletTypeOptionsError,
  showStaleNotice,
  onToggleOutletType,
  onToggleGeography,
  onFocusPublicationsChange,
  onCompetitorsChange,
  onSubmit,
}: ClarifyingQuestionsScreenProps) {
  const helperMessage = showStaleNotice
    ? "Your previous shortlist is out of date. Run the search again to refresh the results with the latest brief or filters."
    : "Please select at least one outlet type and one geography option to continue.";

  return (
    <section className="mx-auto flex w-full max-w-[980px] flex-col gap-8 pb-12">
      <SectionTitle
        title="Tune the editorial search space"
        description="Lock the outlet mix, geography, and extra editorial guidance before the ranked shortlist is generated."
      />

      {errorMessage ? (
        <SurfaceCard
          tone="muted"
          className="border border-[rgba(187,57,43,0.14)] bg-[rgba(255,244,241,0.82)]"
        >
          <div className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-[rgba(148,46,34,0.9)]">
            Search failed
          </div>
          <p className="mt-2 text-sm leading-6 text-[rgba(112,46,40,0.92)]">
            {errorMessage}
          </p>
        </SurfaceCard>
      ) : null}

      <div className="space-y-4">
        <ClarifyingQuestionCard
          label="Outlet types"
          title="Which outlet categories should anchor the search?"
          description="Multi-select the press mix that should influence the ranked shortlist."
          options={outletTypeOptions}
          selected={answers.outletTypes}
          onToggle={onToggleOutletType}
          disabled={isSearching}
        />
        {outletTypeOptionsError ? (
          <p className="text-sm leading-6 text-[rgba(148,46,34,0.92)]">
            {outletTypeOptionsError}
          </p>
        ) : null}
        <ClarifyingQuestionCard
          label="Geography"
          title="Where should the journalist search concentrate?"
          description="Select one geography to focus the shortlist on either US-only, US + EU/UK, or global coverage."
          options={geographyOptions}
          selected={answers.geographies}
          onToggle={onToggleGeography}
          disabled={isSearching}
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <TextField
            label="Focus publications"
            placeholder="e.g. The Information, Bloomberg Green"
            value={answers.focusPublications}
            onChange={(event) => onFocusPublicationsChange(event.target.value)}
            disabled={isSearching}
          />
          <TextField
            label="Competitors or related announcements"
            placeholder="e.g. Redwood Materials, kitchen automation pilot launches"
            value={answers.competitors}
            onChange={(event) => onCompetitorsChange(event.target.value)}
            disabled={isSearching}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-[20px] bg-white/72 px-5 py-4 shadow-[0_12px_34px_rgba(42,52,57,0.05)] ring-1 ring-black/5 backdrop-blur-xl">
        <p className="text-sm text-ink-muted">{helperMessage}</p>
        <Button
          trailingIcon={<ArrowRightIcon className="size-4" />}
          onClick={onSubmit}
          disabled={!canSubmit || isSearching}
        >
          {isSearching
            ? "Searching reporters…"
            : showStaleNotice
              ? "Refresh reporters"
              : "Find reporters"}
        </Button>
      </div>
    </section>
  );
}

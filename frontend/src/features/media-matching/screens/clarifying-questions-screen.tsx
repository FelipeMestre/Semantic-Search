import type {
  ChatMessage,
  ClarifyingAnswers,
  Geography,
  OutletType,
  Scenario,
} from "../lib/types";

import { Button } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { SectionTitle } from "@/components/ui/section-title";
import { TextField } from "@/components/ui/text-field";
import { ChatTranscript } from "../components/chat-transcript";
import { ClarifyingQuestionCard } from "../components/clarifying-question-card";
import { geographyOptions, outletTypeOptions } from "../lib/mock-data";

interface ClarifyingQuestionsScreenProps {
  scenario: Scenario;
  transcript: ChatMessage[];
  answers: ClarifyingAnswers;
  canSubmit: boolean;
  onToggleOutletType: (value: OutletType) => void;
  onToggleGeography: (value: Geography) => void;
  onFocusPublicationsChange: (value: string) => void;
  onCompetitorsChange: (value: string) => void;
  onSubmit: () => void;
}

export function ClarifyingQuestionsScreen({
  scenario,
  transcript,
  answers,
  canSubmit,
  onToggleOutletType,
  onToggleGeography,
  onFocusPublicationsChange,
  onCompetitorsChange,
  onSubmit,
}: ClarifyingQuestionsScreenProps) {
  return (
    <section className="mx-auto flex w-full max-w-[980px] flex-col gap-8 pb-12 pt-3">
      <SectionTitle
        eyebrow="Analysis context"
        title="Tune the editorial search space"
        description="Lock the outlet mix, geography, and extra editorial guidance before the ranked shortlist is generated."
      />

      <ChatTranscript messages={transcript} />

      <div className="space-y-4">
        <ClarifyingQuestionCard
          label="Outlet types"
          title="Which outlet categories should anchor the search?"
          description="Multi-select the press mix that should influence the ranked shortlist."
          options={outletTypeOptions}
          selected={answers.outletTypes}
          onToggle={onToggleOutletType}
        />
        <ClarifyingQuestionCard
          label="Geography"
          title="Where should the journalist search concentrate?"
          description="Use geography to pull in the right mix of US, EU/UK, and global coverage."
          options={geographyOptions}
          selected={answers.geographies}
          onToggle={onToggleGeography}
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <TextField
            label="Focus publications"
            placeholder="e.g. The Information, Bloomberg Green"
            value={answers.focusPublications}
            onChange={(event) => onFocusPublicationsChange(event.target.value)}
          />
          <TextField
            label="Competitors or related announcements"
            placeholder="e.g. Redwood Materials, kitchen automation pilot launches"
            value={answers.competitors}
            onChange={(event) => onCompetitorsChange(event.target.value)}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-[20px] bg-white/72 px-5 py-4 shadow-[0_12px_34px_rgba(42,52,57,0.05)] ring-1 ring-black/5 backdrop-blur-xl">
        <p className="text-sm text-ink-muted">
          Please select at least one outlet type and one geography to continue.
        </p>
        <Button
          trailingIcon={<ArrowRightIcon className="size-4" />}
          onClick={onSubmit}
          disabled={!canSubmit}
        >
          Find reporters
        </Button>
      </div>
    </section>
  );
}

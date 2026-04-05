import { PillGroup } from "@/components/ui/pill-group";
import { SurfaceCard } from "@/components/ui/surface-card";

interface Option<T extends string> {
  id: T;
  label: string;
}

interface ClarifyingQuestionCardProps<T extends string> {
  label: string;
  title: string;
  description?: string;
  options: readonly Option<T>[];
  selected: T[];
  onToggle: (value: T) => void;
  disabled?: boolean;
}

export function ClarifyingQuestionCard<T extends string>({
  label,
  title,
  description,
  options,
  selected,
  onToggle,
  disabled = false,
}: ClarifyingQuestionCardProps<T>) {
  return (
    <SurfaceCard className="space-y-4">
      <div>
        <div className="text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
          {label}
        </div>
        <h3 className="mt-2 text-sm font-semibold text-ink">{title}</h3>
        {description ? (
          <p className="mt-1 text-sm leading-6 text-ink-muted">{description}</p>
        ) : null}
      </div>
      <PillGroup
        options={options}
        selected={selected}
        onToggle={onToggle}
        tone="accent"
        disabled={disabled}
      />
    </SurfaceCard>
  );
}

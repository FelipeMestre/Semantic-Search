import { Chip } from "./chip";

export interface PillOption<T extends string> {
  id: T;
  label: string;
}

interface PillGroupProps<T extends string> {
  options: readonly PillOption<T>[];
  selected: T[];
  onToggle: (value: T) => void;
  tone?: "neutral" | "accent";
  disabled?: boolean;
}

export function PillGroup<T extends string>({
  options,
  selected,
  onToggle,
  tone = "neutral",
  disabled = false,
}: PillGroupProps<T>) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {options.map((option) => (
        <Chip
          key={option.id}
          active={selected.includes(option.id)}
          tone={tone}
          onClick={() => onToggle(option.id)}
          disabled={disabled}
        >
          {option.label}
        </Chip>
      ))}
    </div>
  );
}

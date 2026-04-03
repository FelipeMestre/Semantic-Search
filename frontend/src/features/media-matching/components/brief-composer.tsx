import { Button } from "@/components/ui/button";
import { ArrowRightIcon, LinkIcon, UploadIcon } from "@/components/ui/icons";
import { SurfaceCard } from "@/components/ui/surface-card";
import { TextareaField } from "@/components/ui/textarea-field";

interface BriefComposerProps {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function BriefComposer({
  value,
  placeholder,
  onChange,
  onSubmit,
}: BriefComposerProps) {
  return (
    <div className="space-y-5">
      <SurfaceCard
        tone="glass"
        className="mx-auto w-full max-w-[720px] p-3 sm:p-4"
      >
        <TextareaField
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="min-h-36 border-none bg-transparent px-3 py-3 text-[0.95rem] shadow-none ring-0 placeholder:text-ink-subtle/85"
        />
        <div className="mt-2 flex flex-col gap-4 px-2 pb-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-ink-subtle">
            <button
              type="button"
              className="flex size-9 items-center justify-center rounded-full bg-surface-low hover:bg-surface-high"
            >
              <UploadIcon className="size-4" />
            </button>
            <button
              type="button"
              className="flex size-9 items-center justify-center rounded-full bg-surface-low hover:bg-surface-high"
            >
              <LinkIcon className="size-4" />
            </button>
            <span className="text-xs text-ink-subtle">
              Mock-only workspace · no uploads wired yet
            </span>
          </div>
          <Button
            onClick={onSubmit}
            trailingIcon={<ArrowRightIcon className="size-4" />}
            className="justify-center"
          >
            Find Matches
          </Button>
        </div>
      </SurfaceCard>
    </div>
  );
}

import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BellIcon,
  PlusIcon,
  SettingsIcon,
  UserCircleIcon,
} from "@/components/ui/icons";

interface TopNavigationProps {
  onPrevious?: () => void;
  onNext?: () => void;
  previousDisabled?: boolean;
  nextDisabled?: boolean;
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export function TopNavigation({
  onPrevious,
  onNext,
  previousDisabled = false,
  nextDisabled = false,
  onPrimaryAction,
  primaryActionLabel = "New Pitch",
  secondaryActionLabel,
  onSecondaryAction,
}: TopNavigationProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-black/5 px-6 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-8">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          leadingIcon={<ArrowLeftIcon className="size-4" />}
          onClick={onPrevious}
          disabled={previousDisabled}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          trailingIcon={<ArrowRightIcon className="size-4" />}
          onClick={onNext}
          disabled={nextDisabled}
        >
          Next
        </Button>
      </div>

      <div className="flex items-center gap-2 self-end lg:self-auto">
        {secondaryActionLabel ? (
          <Button variant="secondary" size="sm" onClick={onSecondaryAction}>
            {secondaryActionLabel}
          </Button>
        ) : null}
        <Button
          variant="primary"
          size="sm"
          leadingIcon={<PlusIcon className="size-4" />}
          onClick={onPrimaryAction}
        >
          {primaryActionLabel}
        </Button>
        <IconButton icon={<BellIcon className="size-4" />} />
        <IconButton icon={<SettingsIcon className="size-4" />} />
        <IconButton
          icon={<UserCircleIcon className="size-5" />}
          className="bg-[linear-gradient(135deg,var(--surface-high),var(--surface-highest))] text-ink"
        />
      </div>
    </header>
  );
}

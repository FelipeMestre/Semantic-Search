import { Button } from "@/components/ui/button";
import { DownloadIcon } from "@/components/ui/icons";

interface ExportActionsProps {
  onExportCsv: () => void;
}

export function ExportActions({ onExportCsv }: ExportActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        leadingIcon={<DownloadIcon className="size-4" />}
        onClick={onExportCsv}
      >
        Export CSV
      </Button>
    </div>
  );
}

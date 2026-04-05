import { Button } from "@/components/ui/button";
import { DownloadIcon, MailIcon } from "@/components/ui/icons";

interface ExportActionsProps {
  onExportCsv: () => void;
  onCopyEmailList: () => void;
  emailCopied: boolean;
}

export function ExportActions({
  onExportCsv,
  onCopyEmailList,
  emailCopied,
}: ExportActionsProps) {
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
      <Button
        variant="subtle"
        size="sm"
        leadingIcon={<MailIcon className="size-4" />}
        onClick={onCopyEmailList}
      >
        {emailCopied ? "Copied" : "Copy email list"}
      </Button>
    </div>
  );
}

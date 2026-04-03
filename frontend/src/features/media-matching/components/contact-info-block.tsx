import type { ContactMethod } from "../lib/types";

import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/icon-button";
import { LinkIcon, MailIcon, ShareIcon } from "@/components/ui/icons";
import { formatConfidence } from "../lib/format";

interface ContactInfoBlockProps {
  contact: ContactMethod;
}

export function ContactInfoBlock({ contact }: ContactInfoBlockProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[18px] bg-surface-low px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-ink">
            <MailIcon className="size-4 text-ink-subtle" />
            <span className="break-all">{contact.email}</span>
          </div>
          <Badge tone="success">{formatConfidence(contact.confidence)}</Badge>
        </div>
        {contact.note ? (
          <p className="text-xs leading-5 text-ink-subtle">{contact.note}</p>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <IconButton icon={<LinkIcon className="size-4" />} />
        <IconButton icon={<ShareIcon className="size-4" />} />
      </div>
    </div>
  );
}

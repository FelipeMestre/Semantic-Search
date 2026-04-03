import type { ChatMessage } from "../lib/types";

import { Badge } from "@/components/ui/badge";
import { SurfaceCard } from "@/components/ui/surface-card";
import { cn } from "@/lib/cn";

interface ChatTranscriptProps {
  messages: ChatMessage[];
}

export function ChatTranscript({ messages }: ChatTranscriptProps) {
  return (
    <div className="space-y-4">
      {messages.map((message, index) => {
        const isUser = message.role === "user";

        return (
          <div
            key={message.id}
            className={cn("flex", isUser ? "justify-end" : "justify-start")}
          >
            <SurfaceCard
              tone={isUser ? "glass" : index === 1 ? "default" : "muted"}
              className={cn(
                "max-w-[min(680px,100%)]",
                isUser ? "rounded-tr-md bg-white/88" : "rounded-tl-md",
              )}
            >
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge tone={isUser ? "accent" : "neutral"}>
                    {isUser ? "User brief" : "AI assistant"}
                  </Badge>
                  <span className="text-[0.68rem] uppercase tracking-[0.12em] text-ink-subtle">
                    {message.timestampLabel}
                  </span>
                </div>
                <p className="text-sm leading-7 text-ink">{message.content}</p>
              </div>
            </SurfaceCard>
          </div>
        );
      })}
    </div>
  );
}

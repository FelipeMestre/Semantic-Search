import { SurfaceCard } from "./surface-card";

interface EmptyPanelProps {
  title: string;
  description: string;
}

export function EmptyPanel({ title, description }: EmptyPanelProps) {
  return (
    <SurfaceCard
      tone="muted"
      className="border border-dashed border-black/5 text-center"
    >
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-ink-muted">{description}</p>
    </SurfaceCard>
  );
}

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "./Card";

export interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  hint?: ReactNode;
  className?: string;
}

export function StatCard({ label, value, icon: Icon, hint, className }: StatCardProps) {
  return (
    <Card className={className}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-widest text-ink-3">{label}</p>
          <p className="font-display mt-1.5 text-3xl font-semibold tabular-nums text-ink">{value}</p>
          {hint != null ? <p className="mt-1.5 text-xs text-ink-2">{hint}</p> : null}
        </div>
        {Icon != null ? (
          <Icon className="size-5 shrink-0 text-accent" aria-hidden="true" />
        ) : null}
      </div>
    </Card>
  );
}

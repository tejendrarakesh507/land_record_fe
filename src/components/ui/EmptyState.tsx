import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  hint?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, hint, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center py-12 text-center", className)}>
      <div className="flex size-12 items-center justify-center rounded-full bg-surface-2">
        {Icon != null ? <Icon className="size-6 text-ink-3" aria-hidden="true" /> : null}
      </div>
      <p className="font-display mt-4 text-base font-medium text-ink">{title}</p>
      {hint != null ? <p className="mt-1 text-sm text-ink-2">{hint}</p> : null}
      {action != null ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

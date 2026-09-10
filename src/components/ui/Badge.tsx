import type { ReactNode } from "react";
import { cn } from "@/lib";

export type BadgeTone = "emerald" | "sky" | "amber" | "rose" | "violet" | "slate";

const BADGE_TONES: Record<BadgeTone, string> = {
  emerald: "bg-ok-soft text-ok ring-ok/20",
  sky: "bg-info-soft text-info ring-info/20",
  amber: "bg-warn-soft text-warn ring-warn/25",
  rose: "bg-bad-soft text-bad ring-bad/20",
  violet: "bg-accent-soft text-accent-soft-ink ring-accent/20",
  slate: "bg-surface-2 text-ink-2 ring-line",
};

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = "slate", children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        BADGE_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

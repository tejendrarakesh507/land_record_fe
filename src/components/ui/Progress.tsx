import { cn, confidenceGrade, formatPercent } from "@/lib";

export type ProgressTone = "emerald" | "sky" | "amber" | "rose" | "violet" | "slate";

const PROGRESS_BAR_TONES: Record<ProgressTone, string> = {
  emerald: "bg-ok",
  sky: "bg-info",
  amber: "bg-warn",
  rose: "bg-bad",
  violet: "bg-accent",
  slate: "bg-ink-3",
};

export interface ProgressProps {
  value: number;
  /** Bar color; defaults to the confidence grade tone for this value. */
  tone?: ProgressTone;
  label?: string;
  className?: string;
}

export function Progress({ value, tone, label, className }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const resolved: ProgressTone = tone ?? confidenceGrade(value).tone;
  return (
    <div className={className}>
      {label != null ? (
        <div className="mb-1 flex items-center justify-between text-xs text-ink-2">
          <span>{label}</span>
          <span className="tabular-nums">{formatPercent(value)}</span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-surface-2"
      >
        <div
          className={cn("h-full rounded-full transition-all", PROGRESS_BAR_TONES[resolved])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

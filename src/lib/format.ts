export type ConfidenceTone = "emerald" | "sky" | "amber" | "rose";

export interface ConfidenceGrade {
  label: string;
  tone: ConfidenceTone;
}

/** Spec thresholds: >=90 Excellent, >=75 Good, >=60 Fair, else needs checking; null -> em dash. */
export function confidenceGrade(v: number | null | undefined): ConfidenceGrade {
  if (v == null) return { label: "—", tone: "rose" };
  if (v >= 90) return { label: "Excellent", tone: "emerald" };
  if (v >= 75) return { label: "Good", tone: "sky" };
  if (v >= 60) return { label: "Fair", tone: "amber" };
  return { label: "Needs checking", tone: "rose" };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function formatPercent(v: number | null | undefined): string {
  return v == null ? "—" : `${v.toFixed(1)}%`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

const STATUS_TONES: Record<string, string> = {
  validated: "bg-ok-soft text-ok ring-ok/20",
  needs_review: "bg-warn-soft text-warn ring-warn/25",
  human_verified: "bg-info-soft text-info ring-info/20",
  failed_ocr: "bg-bad-soft text-bad ring-bad/20",
  processing: "bg-surface-2 text-ink-2 ring-line animate-pulse",
  duplicate: "bg-accent-soft text-accent-soft-ink ring-accent/20",
};

export function statusTone(status: string): string {
  return STATUS_TONES[status] ?? "bg-surface-2 text-ink-2 ring-line";
}

export function humanize(s: string): string {
  return s.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

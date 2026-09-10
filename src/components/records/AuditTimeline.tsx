import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui";
import { formatDateTime, humanize } from "@/lib";
import type { AuditEntry } from "@/api/records";

/** "3 hours ago" — relative companion to the absolute timestamp. */
function relativeTime(iso: string | null): string {
  if (!iso) return "—";
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (Math.abs(minutes) < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(-hours, "hour");
  return rtf.format(-Math.round(hours / 24), "day");
}

interface Change {
  field: string;
  before: string | null;
  after: string | null;
}

function Details({ entry }: { entry: AuditEntry }) {
  const [open, setOpen] = useState(false);
  const changes = Array.isArray(entry.details?.changes) ? (entry.details?.changes as Change[]) : [];

  return (
    <div className="mt-1">
      {typeof entry.details?.decision === "string" ? (
        <p className="text-xs text-ink-2">
          Decision: <span className="font-medium text-ink-2">{humanize(entry.details.decision)}</span>
        </p>
      ) : null}
      {changes.length > 0 ? (
        <ul className="grid gap-0.5 text-xs text-ink-2">
          {changes.map((c) => (
            <li key={c.field}>
              <span className="font-medium text-ink-2">{humanize(c.field)}</span>:{" "}
              <span className="line-through">{c.before ?? "—"}</span> → {c.after ?? "—"}
            </li>
          ))}
        </ul>
      ) : null}
      {entry.details != null && Object.keys(entry.details).length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <ChevronDown className={`size-3.5 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            {open ? "Hide details" : "Details"}
          </button>
          {open ? (
            <pre className="mt-1 max-h-64 overflow-auto rounded-lg bg-surface-2 p-3 text-xs text-ink-2 ring-1 ring-line">
              {JSON.stringify(entry.details, null, 2)}
            </pre>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export function AuditTimeline({ entries }: { entries: AuditEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-ink-2">No audit events yet.</p>;
  }
  return (
    <ol className="relative grid gap-5 border-l border-line pl-6">
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[1.81rem] top-1.5 size-2.5 rounded-full bg-accent ring-4 ring-surface"
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink">{humanize(entry.event)}</span>
            <Badge>{entry.actor_email ?? "system"}</Badge>
            <span className="text-xs text-ink-3" title={formatDateTime(entry.created_at)}>
              {relativeTime(entry.created_at)} · {formatDateTime(entry.created_at)}
            </span>
          </div>
          <Details entry={entry} />
        </li>
      ))}
    </ol>
  );
}

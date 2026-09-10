import { useState } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Copy, FileWarning, ScanSearch } from "lucide-react";
import axios from "axios";
import {
  getAudit,
  getRecord,
  reviewRecord,
  type ReviewDecision,
} from "@/api/records";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Select,
  Skeleton,
  StatusBadge,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { AuditTimeline } from "@/components/records/AuditTimeline";
import { FieldsTable } from "@/components/records/FieldsTable";
import { canReview, useAuth } from "@/auth/AuthContext";
import { usePageTitle } from "@/hooks/usePageTitle";
import { confidenceGrade, formatBytes, formatDateTime, formatPercent } from "@/lib";

const DECISION_OPTIONS = [
  { value: "approve", label: "Approve" },
  { value: "correct", label: "Correct" },
  { value: "reject", label: "Reject" },
];

const RING_TONES = {
  emerald: "stroke-ok",
  sky: "stroke-info",
  amber: "stroke-warn",
  rose: "stroke-bad",
};

function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data as { detail?: unknown } | undefined;
    if (typeof detail?.detail === "string") return detail.detail;
    return err.message;
  }
  return err instanceof Error ? err.message : "Something went wrong.";
}

function isNotFound(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 404;
}

/** Circular confidence ring with the spec grade label. */
function Gauge({ value }: { value: number | null }) {
  const grade = confidenceGrade(value);
  const pct = Math.min(100, Math.max(0, value ?? 0));
  const circumference = 2 * Math.PI * 34;
  return (
    <div className="relative grid size-24 shrink-0 place-items-center">
      <svg viewBox="0 0 80 80" className="size-24 -rotate-90" role="img"
           aria-label={`Average confidence ${formatPercent(value)} (${grade.label})`}>
        <circle cx="40" cy="40" r="34" fill="none" strokeWidth="7" className="stroke-surface-2" />
        <circle
          cx="40" cy="40" r="34" fill="none" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * circumference} ${circumference}`}
          className={RING_TONES[grade.tone]}
        />
      </svg>
      <div className="absolute text-center leading-tight">
        <p className="text-sm font-semibold tabular-nums text-ink">{formatPercent(value)}</p>
        <p className="text-xs text-ink-2">{grade.label}</p>
      </div>
    </div>
  );
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="text-sm text-ink-2">
      <span className="text-ink-3">{label}: </span>
      <span className="font-medium text-ink-2">{children}</span>
    </p>
  );
}

export function RecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [decision, setDecision] = useState<ReviewDecision>("approve");
  const [comment, setComment] = useState("");

  const { data: record, isLoading, error, refetch } = useQuery({
    queryKey: ["records", "detail", id],
    queryFn: () => getRecord(id!),
    enabled: id != null,
    refetchInterval: (query) =>
      query.state.data?.validation_status === "processing" ? 3_000 : false,
  });

  const {
    data: audit = [],
    isPending: auditLoading,
    error: auditError,
    refetch: refetchAudit,
  } = useQuery({
    queryKey: ["records", "audit", id],
    queryFn: () => getAudit(id!),
    enabled: id != null,
  });

  usePageTitle(record?.file_name ?? "Record");

  const review = useMutation({
    mutationFn: (body: Parameters<typeof reviewRecord>[1]) => reviewRecord(id!, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["records"] });
      toast.success("Review saved");
      setEditing(false);
      setDraft({});
      setComment("");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function submitReview() {
    if (record == null) return;
    const changed: Record<string, string> = {};
    for (const [name, value] of Object.entries(draft)) {
      if (value !== (record.fields?.[name]?.value ?? "")) changed[name] = value;
    }
    review.mutate({ decision, fields: changed, comment: comment.trim() || null });
  }

  if (isLoading) {
    return (
      <div className="grid gap-4">
        <Card bodyClassName="grid gap-3">
          <Skeleton className="h-7 w-72 rounded-lg" />
          <Skeleton className="h-4 w-96 rounded-lg" />
        </Card>
        <Card bodyClassName="p-0">
          <div className="grid gap-3 p-5">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-10 rounded-lg" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (error != null || record == null) {
    return (
      <Card>
        {isNotFound(error) ? (
          <EmptyState
            icon={ScanSearch}
            title="Record not found"
            hint="It may have been removed, or the link is wrong."
            action={
              <Button variant="secondary" onClick={() => void navigate("/records")}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to records
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={FileWarning}
            title="Couldn't load record"
            hint={errorMessage(error ?? "Unknown error")}
            action={<Button onClick={() => void refetch()}>Retry</Button>}
          />
        )}
      </Card>
    );
  }

  const requested = record.ocr_language_requested;
  const fallback = requested != null && record.ocr_language !== requested;
  const uploader = audit.find((e) => e.event === "upload")?.actor_email ?? null;

  return (
    <div className="grid gap-4">
      <Card bodyClassName="flex flex-wrap items-start gap-5">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold text-ink">{record.file_name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {record.validation_status != null ? (
              <StatusBadge status={record.validation_status} />
            ) : null}
            {record.ocr_engine ? <Badge>{record.ocr_engine}</Badge> : null}
            {fallback ? (
              <Badge tone="amber">
                OCR fell back to {record.ocr_language ?? "—"} (requested {requested})
              </Badge>
            ) : null}
          </div>
          <div className="mt-3 grid gap-0.5 sm:grid-cols-2">
            <Meta label="Uploaded">
              {uploader ?? "—"} · {formatDateTime(record.created_at)}
            </Meta>
            <Meta label="OCR language">{record.ocr_language ?? "—"}</Meta>
            <Meta label="Pipeline">{record.pipeline_ms != null ? `${record.pipeline_ms} ms` : "—"}</Meta>
            <Meta label="File">
              {formatBytes(record.file_size_bytes)} · {(record.file_type ?? "?").toUpperCase()}
            </Meta>
          </div>
        </div>
        <Gauge value={record.average_confidence ?? null} />
      </Card>

      {record.duplicate_of_id != null ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-accent-soft px-5 py-3 ring-1 ring-accent/20">
          <p className="text-sm font-medium text-accent-soft-ink">
            This looks like a duplicate of an earlier upload
          </p>
          <Link
            to={`/records/${record.duplicate_of_id}`}
            className="text-sm font-semibold text-accent-soft-ink hover:underline"
          >
            Compare with original record
          </Link>
        </div>
      ) : null}

      <Tabs defaultValue="fields">
        <TabsList>
          <TabsTrigger value="fields">Fields</TabsTrigger>
          <TabsTrigger value="ocr">OCR text</TabsTrigger>
          <TabsTrigger value="audit">Audit</TabsTrigger>
        </TabsList>

        <TabsContent value="fields">
          <div className="grid gap-4">
            {canReview(user) ? (
              <div className="flex justify-end">
                <Button
                  variant={editing ? "secondary" : "primary"}
                  onClick={() => {
                    setEditing((e) => !e);
                    setDraft({});
                  }}
                >
                  {editing ? "Cancel" : "Edit fields"}
                </Button>
              </div>
            ) : null}

            <Card bodyClassName="p-0">
              {/* key: uncontrolled inputs must remount (fresh values) when modes swap */}
              <FieldsTable
                key={editing ? "edit" : "view"}
                fields={record.fields}
                editing={editing}
                onChange={(name, value) => setDraft((d) => ({ ...d, [name]: value }))}
              />
            </Card>

            {editing ? (
              <Card title="Review decision" bodyClassName="grid gap-3">
                <label className="grid gap-1.5">
                  <span className="text-sm font-medium text-ink-2">Comment</span>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={3}
                    placeholder="Optional note about this decision…"
                    className="w-full rounded-lg bg-surface px-3 py-2 text-sm text-ink ring-1 ring-line-strong outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-accent"
                  />
                </label>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-44">
                    <Select
                      label="Decision"
                      options={DECISION_OPTIONS}
                      value={decision}
                      onChange={(e) => setDecision(e.target.value as ReviewDecision)}
                    />
                  </div>
                  <Button loading={review.isPending} onClick={submitReview}>
                    Submit review
                  </Button>
                </div>
              </Card>
            ) : null}
          </div>
        </TabsContent>

        <TabsContent value="ocr">
          <div className="relative">
            <Button
              variant="secondary"
              size="sm"
              className="absolute right-2 top-2"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(record.raw_text ?? "")
                  .then(() => toast.success("OCR text copied"))
                  .catch(() => toast.error("Couldn't copy"));
              }}
            >
              <Copy className="size-4" aria-hidden="true" />
              Copy
            </Button>
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-surface-2 p-4 text-xs text-ink-2 ring-1 ring-line">
              {record.raw_text ?? "—"}
            </pre>
          </div>
        </TabsContent>

        <TabsContent value="audit">
          {/* A failed audit GET must not read as "no events". */}
          {auditError != null ? (
            <EmptyState
              icon={FileWarning}
              title="Couldn't load audit trail"
              hint={errorMessage(auditError)}
              action={<Button onClick={() => void refetchAudit()}>Retry</Button>}
            />
          ) : auditLoading ? (
            <div className="grid gap-3">
              <Skeleton className="h-6 w-64 rounded-lg" />
              <Skeleton className="h-6 w-96 rounded-lg" />
            </div>
          ) : (
            <AuditTimeline entries={audit} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileUp, Upload } from "lucide-react";
import axios from "axios";
import { bulkUpload, uploadRecord, type RecordDetail } from "@/api/records";
import { listSamples, uploadSample } from "@/api/samples";
import { Button, Dialog, DialogContent, Spinner, StatusBadge } from "@/components/ui";
import { confidenceGrade, formatBytes, formatPercent } from "@/lib";

// Client-side mirrors of the backend upload gates: ALLOWED_EXTENSIONS and MAX_UPLOAD_MB
// per file (app/core/config.py), plus _reject_oversize_body's whole-request cap of
// MAX_UPLOAD_MB + 1 MB (app/api/routes/records.py). The 10-file batch cap is a frontend
// choice; the backend's bulk endpoint allows 20.
const ALLOWED = new Set([".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp", ".pdf"]);
const MAX_MB = 10;
const MAX_BATCH = 10;
const MAX_BODY_BYTES = (MAX_MB + 1) * 1024 * 1024;

interface Chip {
  key: string;
  file: File;
  state: "queued" | "uploading" | "done" | "failed";
  status?: string | null;
  error?: string;
}

interface Rejection {
  name: string;
  reason: string;
}

function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data as { detail?: unknown } | undefined;
    if (typeof detail?.detail === "string") return detail.detail;
    return err.message;
  }
  return err instanceof Error ? err.message : "Upload failed.";
}

export function UploadDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const seq = useRef(0);
  const [chips, setChips] = useState<Chip[]>([]);
  const [rejections, setRejections] = useState<Rejection[]>([]);
  const [batchWarning, setBatchWarning] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RecordDetail | null>(null);
  const [bulkCount, setBulkCount] = useState<number | null>(null);
  const [sampleBusy, setSampleBusy] = useState<string | null>(null);

  const { data: samples } = useQuery({
    queryKey: ["samples"],
    queryFn: listSamples,
    enabled: open,
  });

  function invalidate() {
    void qc.invalidateQueries({ queryKey: ["records"] });
    void qc.invalidateQueries({ queryKey: ["dashboard"] });
  }

  function addFiles(list: FileList | File[]) {
    const accepted: Chip[] = [];
    const rejected: Rejection[] = [];
    for (const file of Array.from(list)) {
      const dot = file.name.lastIndexOf(".");
      const ext = dot === -1 ? "" : file.name.slice(dot).toLowerCase();
      if (!ALLOWED.has(ext)) {
        rejected.push({ name: file.name, reason: ext ? `${ext} is not allowed` : "has no file extension" });
      } else if (file.size > MAX_MB * 1024 * 1024) {
        rejected.push({ name: file.name, reason: `exceeds the ${MAX_MB} MB limit (${formatBytes(file.size)})` });
      } else {
        seq.current += 1;
        accepted.push({ key: `${file.name}-${seq.current}`, file, state: "queued" });
      }
    }
    setRejections(rejected);
    setResult(null);
    setBulkCount(null);

    // Chips represent one batch: once everything is done/failed, a new selection
    // replaces them. Queued AND uploading chips are the live batch — a new
    // selection appends to them, never replaces them mid-upload.
    const pending = chips.filter((c) => c.state === "queued" || c.state === "uploading");
    const selected = pending.length === 0 ? accepted : [...pending, ...accepted];

    const warnings: string[] = [];
    if (selected.length > MAX_BATCH) {
      selected.length = MAX_BATCH;
      warnings.push(
        `Only the first ${MAX_BATCH} files per batch are uploaded — the backend processes batches sequentially.`,
      );
    }
    // The backend rejects any request body over MAX_UPLOAD_MB + 1 MB — fail here, not server-side.
    let bytes = 0;
    const kept = selected.filter((c) => {
      if (c.state === "uploading") return true; // already in flight; not part of the next request
      if (bytes + c.file.size > MAX_BODY_BYTES) return false;
      bytes += c.file.size;
      return true;
    });
    if (kept.length < selected.length) {
      warnings.push(
        `Batch is limited to ${formatBytes(MAX_BODY_BYTES)} per request — the remaining files were dropped; upload them separately.`,
      );
    }
    setBatchWarning(warnings.length > 0 ? warnings.join(" ") : null);
    setChips(
      pending.length === 0
        ? kept
        : [...chips.filter((c) => !pending.includes(c)), ...kept],
    );
  }

  function setChip(key: string, patch: Partial<Chip>) {
    setChips((prev) => prev.map((c) => (c.key === key ? { ...c, ...patch } : c)));
  }

  async function doUpload() {
    const pending = chips.filter((c) => c.state === "queued");
    if (pending.length === 0) return;
    setBusy(true);
    setResult(null);
    setBulkCount(null);
    setChips((prev) =>
      prev.map((c) => (pending.some((p) => p.key === c.key) ? { ...c, state: "uploading" } : c)),
    );
    try {
      if (pending.length === 1) {
        const record = await uploadRecord(pending[0].file);
        setResult(record);
        // Status lives in the result card — a badge here too would duplicate it.
        setChip(pending[0].key, { state: "done" });
      } else {
        const out = await bulkUpload(pending.map((c) => c.file));
        setBulkCount(out.total);
        setChips((prev) =>
          prev.map((c) => {
            const idx = pending.findIndex((p) => p.key === c.key);
            return idx === -1 || c.state !== "uploading"
              ? c
              : { ...c, state: "done", status: out.items[idx]?.validation_status ?? null };
          }),
        );
        toast.success(`Processing ${out.total} in the background — watch them finish in the ledger`);
      }
      invalidate();
    } catch (err) {
      const message = errorMessage(err);
      toast.error(message);
      setChips((prev) =>
        prev.map((c) => (c.state === "uploading" ? { ...c, state: "failed", error: message } : c)),
      );
    } finally {
      setBusy(false);
    }
  }

  async function doSample(name: string) {
    setSampleBusy(name);
    setResult(null);
    setBulkCount(null);
    try {
      setResult(await uploadSample(name));
      invalidate();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSampleBusy(null);
    }
  }

  const queued = chips.filter((c) => c.state === "queued").length;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Upload documents"
        description="PNG, JPG, TIFF, BMP, WEBP or PDF — up to 10 MB each."
        className="left-auto right-0 top-0 h-dvh max-h-dvh w-full max-w-md translate-x-0 translate-y-0 rounded-none rounded-l-xl"
      >
        <div className="grid gap-4">
          <label
            className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line-strong p-6 text-center text-sm text-ink-2 transition hover:border-accent hover:bg-accent-soft/50"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
          >
            <FileUp className="size-6 text-ink-3" aria-hidden="true" />
            <span>
              Drag &amp; drop files here, or <span className="font-medium text-accent">browse</span>
            </span>
            <input
              data-testid="file-input"
              type="file"
              multiple
              className="sr-only"
              onChange={(e) => {
                if (e.target.files?.length) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>

          {batchWarning != null ? (
            <p className="text-xs text-warn" role="alert">{batchWarning}</p>
          ) : null}

          {rejections.length > 0 ? (
            <ul className="grid gap-1 text-xs text-bad" role="alert">
              {rejections.map((r) => (
                <li key={r.name}>{r.name}: {r.reason}</li>
              ))}
            </ul>
          ) : null}

          {chips.length > 0 ? (
            <ul className="grid gap-1.5">
              {chips.map((c) => (
                <li
                  key={c.key}
                  className="flex items-center justify-between gap-2 rounded-lg bg-surface-2 px-3 py-2 text-sm ring-1 ring-line"
                >
                  <span className="truncate text-ink-2">{c.file.name}</span>
                  {c.state === "queued" ? (
                    <span className="shrink-0 text-xs text-ink-3">Queued</span>
                  ) : c.state === "uploading" ? (
                    <Spinner className="size-4 shrink-0" />
                  ) : c.state === "failed" ? (
                    <span className="shrink-0 text-xs text-bad">{c.error}</span>
                  ) : c.status != null ? (
                    <StatusBadge status={c.status} className="shrink-0" />
                  ) : (
                    <span className="shrink-0 text-xs text-ok">Done</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}

          {result != null ? (
            <div className="grid gap-1 rounded-xl bg-surface-2 p-4 ring-1 ring-line">
              <p className="truncate font-medium text-ink">{result.file_name}</p>
              <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
                {result.validation_status != null ? (
                  <StatusBadge status={result.validation_status} />
                ) : null}
                <span>
                  {formatPercent(result.average_confidence)} ·{" "}
                  {confidenceGrade(result.average_confidence).label}
                </span>
              </div>
              <Link
                to={`/records/${result.id}`}
                className="text-sm font-medium text-accent hover:underline"
              >
                Open record
              </Link>
            </div>
          ) : null}

          {bulkCount != null ? (
            <p className="text-sm text-ink-2" role="status">
              Processing {bulkCount} in the background — watch them finish in the ledger
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            {samples != null && samples.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-ink-3">Try a sample:</span>
                {samples.map((s) => (
                  <Button
                    key={s.name}
                    variant="secondary"
                    size="sm"
                    loading={sampleBusy === s.name}
                    disabled={sampleBusy != null || busy}
                    onClick={() => void doSample(s.name)}
                  >
                    {s.name}
                  </Button>
                ))}
              </div>
            ) : null}
            <Button loading={busy} disabled={queued === 0} onClick={() => void doUpload()}>
              <Upload className="size-4" aria-hidden="true" />
              Upload {queued} {queued === 1 ? "file" : "files"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

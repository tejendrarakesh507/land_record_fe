import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, FileSpreadsheet, FileText, ScanSearch, Upload } from "lucide-react";
import { exportViaFetch, listRecords, type RecordFilters } from "@/api/records";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Skeleton,
  StatusBadge,
  Table,
  Td,
  Tr,
} from "@/components/ui";
import { ConfidenceBar } from "@/components/records/ConfidenceBar";
import { UploadDrawer } from "@/components/records/UploadDrawer";
import { formatDateTime } from "@/lib";
import { usePageTitle } from "@/hooks/usePageTitle";

const PAGE_SIZE = 50;

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "validated", label: "Validated" },
  { value: "needs_review", label: "Needs review" },
  { value: "human_verified", label: "Human verified" },
  { value: "failed_ocr", label: "Failed OCR" },
  { value: "processing", label: "Processing" },
];

const HEAD = ["File", "Owner", "Village/Survey", "Status", "Confidence", "Uploaded"];

function download(blob: Blob, format: "csv" | "xlsx") {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `records-${new Date().toISOString().slice(0, 10)}.${format}`;
  a.click();
  URL.revokeObjectURL(url);
}

export function RecordsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [exporting, setExporting] = useState<"csv" | "xlsx" | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  usePageTitle("Records");

  const filters: RecordFilters = {
    status: searchParams.get("status") || undefined,
    q: searchParams.get("q") || undefined,
    duplicates_only: searchParams.get("dupes") === "1",
    limit: PAGE_SIZE,
    offset: Number(searchParams.get("offset")) || 0,
  };

  const qParam = searchParams.get("q") ?? "";
  const [qDraft, setQDraft] = useState(qParam);
  const [syncedQ, setSyncedQ] = useState(qParam);
  // Keep the draft in sync when the URL changes underneath us (back/forward).
  if (syncedQ !== qParam) {
    setSyncedQ(qParam);
    setQDraft(qParam);
  }

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(patch)) {
        if (value == null || value === "") next.delete(key);
        else next.set(key, value);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  // Debounce typing into the q filter; every filter change resets pagination.
  useEffect(() => {
    if (qDraft === qParam) return;
    const timer = setTimeout(() => updateParams({ q: qDraft, offset: null }), 300);
    return () => clearTimeout(timer);
  }, [qDraft, qParam, updateParams]);

  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ["records", filters],
    queryFn: () => listRecords(filters),
    placeholderData: keepPreviousData,
    // Poll only while something on this page is still in the pipeline.
    refetchInterval: (query) =>
      query.state.data?.items.some((r) => r.validation_status === "processing")
        ? 3_000
        : false,
  });

  async function doExport(format: "csv" | "xlsx") {
    setExporting(format);
    try {
      download(await exportViaFetch(format, filters), format);
    } catch {
      toast.error("Export failed. Please try again.");
    } finally {
      setExporting(null);
    }
  }

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const offset = filters.offset ?? 0;
  const showing = `Showing ${total === 0 ? 0 : offset + 1}–${Math.min(offset + PAGE_SIZE, total)} of ${total}`;

  // Rows vanished at this offset (deletion, shared URL) — go back to page 1
  // instead of showing a false "no match" with the filters still applied.
  useEffect(() => {
    if (data != null && data.items.length === 0 && offset > 0) {
      updateParams({ offset: null });
    }
  }, [data, offset, updateParams]);

  return (
    <div className="grid gap-4">
      <Card bodyClassName="flex flex-wrap items-end gap-3">
        <div className="w-full max-w-xs">
          <Input
            type="search"
            placeholder="Search file, owner, village…"
            aria-label="Search records"
            value={qDraft}
            onChange={(e) => setQDraft(e.target.value)}
          />
        </div>
        <div className="w-44">
          <Select
            aria-label="Filter by status"
            options={STATUS_OPTIONS}
            value={filters.status ?? ""}
            onChange={(e) => updateParams({ status: e.target.value, offset: null })}
          />
        </div>
        <Button
          variant={filters.duplicates_only ? "primary" : "secondary"}
          aria-pressed={filters.duplicates_only}
          onClick={() =>
            updateParams({ dupes: filters.duplicates_only ? null : "1", offset: null })
          }
        >
          Duplicates only
        </Button>

        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="secondary"
            loading={exporting === "csv"}
            disabled={exporting != null}
            onClick={() => void doExport("csv")}
          >
            <Download className="size-4" aria-hidden="true" />
            Export CSV
          </Button>
          <Button
            variant="secondary"
            loading={exporting === "xlsx"}
            disabled={exporting != null}
            onClick={() => void doExport("xlsx")}
          >
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            Export XLSX
          </Button>
          <Button onClick={() => setUploadOpen(true)}>
            <Upload className="size-4" aria-hidden="true" />
            Upload
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <Card bodyClassName="p-0">
          <div className="grid gap-3 p-5">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-10 rounded-lg" />
            ))}
          </div>
        </Card>
      ) : error != null || data == null ? (
        <Card>
          <EmptyState
            icon={ScanSearch}
            title="Couldn't load records"
            hint="Check your connection and try again."
            action={<Button onClick={() => void refetch()}>Retry</Button>}
          />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title="No records match"
            hint="Try clearing the search or filters."
            action={
              <Button variant="secondary" onClick={() => setSearchParams({})}>
                Clear filters
              </Button>
            }
          />
        </Card>
      ) : (
        <Card bodyClassName="p-0">
          <Table head={HEAD}>
            {items.map((r) => (
              <Tr
                key={r.id}
                className="cursor-pointer"
                onClick={() => void navigate(`/records/${r.id}`)}
              >
                <Td className="max-w-56">
                  <Link
                    to={`/records/${r.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="font-medium text-accent hover:underline"
                  >
                    {r.file_name}
                  </Link>
                </Td>
                <Td className="max-w-40 truncate">{r.owner_name ?? "—"}</Td>
                <Td>
                  {r.village ?? "—"} / {r.survey_number ?? "—"}
                </Td>
                <Td>
                  <span className="inline-flex items-center gap-1.5">
                    {r.validation_status != null ? (
                      <StatusBadge status={r.validation_status} />
                    ) : (
                      "—"
                    )}
                    {r.duplicate_of_id != null ? <Badge tone="violet">Duplicate</Badge> : null}
                  </span>
                </Td>
                <Td>
                  <ConfidenceBar value={r.average_confidence ?? null} className="w-36" />
                </Td>
                <Td className="whitespace-nowrap">{formatDateTime(r.created_at)}</Td>
              </Tr>
            ))}
          </Table>

          <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
            <p className="text-sm text-ink-2 tabular-nums">{showing}</p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={offset === 0}
                onClick={() => updateParams({ offset: String(Math.max(0, offset - PAGE_SIZE)) })}
              >
                Prev
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={offset + PAGE_SIZE >= total}
                onClick={() => updateParams({ offset: String(offset + PAGE_SIZE) })}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      <UploadDrawer open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}

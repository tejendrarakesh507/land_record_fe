import { http } from "./client";

/** Mirrors backend app/schemas/record.py (RecordOut / RecordListItem / AuditOut). */
export interface FieldExtraction {
  value: string | null;
  confidence: number | null;
  source: string;
  format_ok?: boolean | null;
  issue?: string | null;
}

export interface RecordListItem {
  id: string;
  file_name: string;
  file_type: string;
  file_size_bytes: number;
  ocr_engine?: string | null;
  ocr_language?: string | null;
  ocr_language_requested?: string | null;
  ocr_preprocessing?: unknown;
  fields?: Record<string, FieldExtraction> | null;
  owner_name?: string | null;
  survey_number?: string | null;
  village?: string | null;
  tehsil?: string | null;
  average_confidence?: number | null;
  validation_status?: string | null;
  reviewer?: string | null;
  reviewer_id?: string | null;
  reviewed_at?: string | null;
  duplicate_of_id?: string | null;
  pipeline_ms?: number | null;
  created_at?: string | null;
}

export interface RecordDetail extends RecordListItem {
  raw_text?: string | null;
  validation_report?: unknown;
}

export interface RecordListOut {
  items: RecordListItem[];
  total: number;
}

export interface RecordFilters {
  status?: string;
  q?: string;
  duplicates_only?: boolean;
  limit?: number;
  offset?: number;
}

export interface AuditEntry {
  id: number;
  record_id: string | null;
  actor_id: string | null;
  actor_email: string | null;
  event: string;
  details: Record<string, unknown> | null;
  created_at: string | null;
}

export type ReviewDecision = "approve" | "correct" | "reject";

export async function listRecords(f: RecordFilters): Promise<RecordListOut> {
  const { data } = await http.get<RecordListOut>("/records", {
    params: {
      status: f.status,
      q: f.q,
      duplicates_only: f.duplicates_only || undefined,
      limit: f.limit,
      offset: f.offset,
    },
  });
  return data;
}

export async function getRecord(id: string): Promise<RecordDetail> {
  const { data } = await http.get<RecordDetail>(`/records/${id}`);
  return data;
}

export async function getAudit(id: string): Promise<AuditEntry[]> {
  const { data } = await http.get<AuditEntry[]>(`/records/${id}/audit`);
  return data;
}

export async function reviewRecord(
  id: string,
  body: { decision: ReviewDecision; fields?: Record<string, string>; comment?: string | null },
): Promise<RecordDetail> {
  const { data } = await http.patch<RecordDetail>(`/records/${id}/review`, body);
  return data;
}

/** Shareable absolute export URL (the backend ignores limit/offset on exports). */
export function exportUrl(format: "csv" | "xlsx", f: RecordFilters): string {
  const params = new URLSearchParams({ format });
  if (f.status) params.set("status", f.status);
  if (f.q) params.set("q", f.q);
  if (f.duplicates_only) params.set("duplicates_only", "true");
  return `/api/records/export?${params.toString()}`;
}

export async function uploadRecord(file: File): Promise<RecordDetail> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await http.post<RecordDetail>("/records/upload", form);
  return data;
}

/** Backend processes these in the background (202) — poll the ledger for results. */
export async function bulkUpload(files: File[]): Promise<RecordListOut> {
  const form = new FormData();
  for (const f of files) form.append("files", f);
  const { data } = await http.post<RecordListOut>("/records/bulk", form);
  return data;
}

/** Anchor downloads drop the Authorization header, so exports go through axios instead. */
export async function exportViaFetch(format: "csv" | "xlsx", f: RecordFilters): Promise<Blob> {
  // exportUrl is server-absolute ("/api/..."); http already prefixes "/api".
  const { data } = await http.get<Blob>(exportUrl(format, f).replace(/^\/api/, ""), {
    responseType: "blob",
  });
  return data;
}

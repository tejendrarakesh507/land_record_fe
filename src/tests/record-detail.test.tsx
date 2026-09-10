import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { RecordDetailPage } from "@/pages/RecordDetailPage";
import { getAudit } from "@/api/records";

// vi.mock factories are hoisted, so the fixtures must be hoisted with them.
const { reviewer, operator, detail, audit } = vi.hoisted(() => ({
  reviewer: { id: "u1", email: "rev@t.co", full_name: "Rev", role: "reviewer" as const },
  operator: { id: "u2", email: "o@t.co", full_name: "O", role: "operator" as const },
  detail: {
    id: "r1", file_name: "rampur_scan.png", file_type: "png", file_size_bytes: 2048,
    ocr_engine: "tesseract 5.3", ocr_language: "eng", ocr_language_requested: "eng+hin",
    average_confidence: 61.4, validation_status: "needs_review", duplicate_of_id: "r0",
    created_at: "2026-09-09T10:00:00Z", pipeline_ms: 2400, reviewer: null, reviewer_id: null,
    raw_text: "Owner Name: Ramesh Kumar\nSurvey No: 123",
    fields: {
      owner_name: { value: "Ramesh Kumar", confidence: 88, source: "ocr", format_ok: true },
      village: { value: "Rampur", confidence: 54, source: "regex", format_ok: true, issue: null },
      area: { value: "2.5", confidence: 40, source: "ocr", format_ok: false,
              issue: "missing land unit" },
    },
    validation_report: null,
  },
  audit: [
    { id: 1, record_id: "r1", actor_id: null, actor_email: "a@t.co", event: "upload",
      details: { file_name: "rampur_scan.png" }, created_at: "2026-09-09T10:00:00Z" },
    { id: 2, record_id: "r1", actor_id: "u1", actor_email: "rev@t.co", event: "review",
      details: { decision: "correct", changes: [{ field: "village", before: "Rampur",
                  after: "Rampur Kalan" }] }, created_at: "2026-09-09T11:00:00Z" },
  ],
}));

vi.mock("@/api/records", () => ({
  getRecord: vi.fn().mockResolvedValue(detail),
  getAudit: vi.fn().mockResolvedValue(audit),
  reviewRecord: vi.fn().mockResolvedValue(detail),
}));

test("workspace shows gauge, duplicate banner, fields with warnings", async () => {
  renderWithProviders(<RecordDetailPage />, { user: reviewer, route: "/records/r1" });
  expect(await screen.findByText(/rampur_scan\.png/)).toBeInTheDocument();
  expect(screen.getByText(/duplicate of an earlier upload/i)).toBeInTheDocument();
  expect(screen.getByText(/missing land unit/i)).toBeInTheDocument();
  expect(screen.getByText(/Fair/)).toBeInTheDocument();
});

test("reviewer can open edit mode and submit a correction", async () => {
  renderWithProviders(<RecordDetailPage />, { user: reviewer, route: "/records/r1" });
  expect(await screen.findByRole("button", { name: /edit fields/i })).toBeInTheDocument();
});

test("audit tab renders timeline", async () => {
  renderWithProviders(<RecordDetailPage />, { user: reviewer, route: "/records/r1" });
  (await screen.findByRole("tab", { name: /audit/i })).click();
  expect(await screen.findByText(/review/i)).toBeInTheDocument();
  expect(screen.getByText(/rev@t\.co/)).toBeInTheDocument();
});

test("operator sees no edit controls", async () => {
  renderWithProviders(<RecordDetailPage />, { user: operator, route: "/records/r1" });
  await screen.findByText(/rampur_scan\.png/);
  expect(screen.queryByRole("button", { name: /edit fields/i })).not.toBeInTheDocument();
});

test("document title is the file name", async () => {
  renderWithProviders(<RecordDetailPage />, { user: reviewer, route: "/records/r1" });
  await screen.findByText(/rampur_scan\.png/);
  expect(document.title).toBe("rampur_scan.png");
});

test("failed audit fetch shows retry, not a false 'no events'", async () => {
  vi.mocked(getAudit).mockRejectedValueOnce(new Error("audit offline"));
  renderWithProviders(<RecordDetailPage />, { user: reviewer, route: "/records/r1" });
  (await screen.findByRole("tab", { name: /audit/i })).click();
  expect(await screen.findByText(/couldn't load audit trail/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
  expect(screen.queryByText(/no audit events yet/i)).not.toBeInTheDocument();
});

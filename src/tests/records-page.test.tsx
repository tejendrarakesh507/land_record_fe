import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { RecordsPage } from "@/pages/RecordsPage";
import { listRecords } from "@/api/records";

const operator = { id: "1", email: "o@t.co", full_name: "O", role: "operator" as const };

vi.mock("@/api/records", () => ({
  listRecords: vi.fn().mockResolvedValue({
    total: 2,
    items: [
      { id: "a", file_name: "khatauni_042.pdf", owner_name: "Ramesh Kumar",
        village: "Rampur", survey_number: "123", validation_status: "validated",
        average_confidence: 96.2, file_type: "pdf", file_size_bytes: 2048,
        created_at: "2026-09-09T10:00:00Z", duplicate_of_id: null },
      { id: "b", file_name: "gata_1187.png", owner_name: "Suresh",
        village: "Bundi", survey_number: "1187", validation_status: "needs_review",
        average_confidence: 61.4, file_type: "png", file_size_bytes: 1048576,
        created_at: "2026-09-09T11:00:00Z", duplicate_of_id: "a" },
    ],
  }),
  exportViaFetch: vi.fn().mockResolvedValue(new Blob()),
}));

test("ledger renders rows, badges, grades, pagination totals", async () => {
  renderWithProviders(<RecordsPage />, { user: operator, route: "/records" });
  expect(await screen.findByText(/khatauni_042\.pdf/)).toBeInTheDocument();
  expect(screen.getByText(/Rampur/)).toBeInTheDocument();
  expect(await screen.findByText("Duplicate")).toBeInTheDocument();     // violet badge
  expect(screen.getByText(/Excellent/)).toBeInTheDocument();
  expect(screen.getByText(/Fair/)).toBeInTheDocument();
  expect(screen.getByText(/Showing 1–2 of 2/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /export csv/i })).toBeInTheDocument();
});

test("stale offset past the last page clamps back to page 1", async () => {
  vi.mocked(listRecords)
    .mockResolvedValueOnce({ total: 2, items: [] })
    .mockResolvedValue({
      total: 2,
      items: [
        { id: "a", file_name: "khatauni_042.pdf", file_type: "pdf",
          file_size_bytes: 2048, validation_status: "validated",
          average_confidence: 96.2, created_at: "2026-09-09T10:00:00Z" },
      ],
    });
  renderWithProviders(<RecordsPage />, { user: operator, route: "/records?offset=50" });
  expect(await screen.findByText(/khatauni_042\.pdf/)).toBeInTheDocument();
  expect(listRecords).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 0 }));
});

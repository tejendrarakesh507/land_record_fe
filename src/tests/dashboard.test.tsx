import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { DashboardPage } from "@/pages/DashboardPage";

// vi.mock factories are hoisted, so the fixture must be hoisted with them.
const { data } = vi.hoisted(() => ({
  data: {
    totals: { documents: 42, validated: 30, needs_review: 7, human_verified: 4,
              failed_ocr: 1, processing: 0 },
    average_confidence: 91.4,
    confidence_breakdown: { ocr_confidence: 88, completeness: 95, validity: 92 },
    by_language: { eng: 40, hin: 2 },
    audit_events: 120,
    recent_records: [{ id: "r1", file_name: "khatauni_042.pdf",
                       validation_status: "validated", average_confidence: 96.2,
                       created_at: "2026-09-09T10:00:00Z" }],
    trend: [], confidence_histogram: [], reviewer_workload: [],
    duplicates: 3, avg_pipeline_ms: 812,
  },
}));

vi.mock("@/api/dashboard", () => ({ getDashboard: vi.fn().mockResolvedValue(data) }));

test("dashboard renders KPIs and recent uploads", async () => {
  renderWithProviders(<DashboardPage />, { user: null, route: "/" });
  expect(await screen.findByText("42")).toBeInTheDocument();
  expect(await screen.findByText("91.4%")).toBeInTheDocument();
  expect(await screen.findByText(/khatauni_042\.pdf/)).toBeInTheDocument();
  expect(await screen.findByText(/excellent/i)).toBeInTheDocument();
});

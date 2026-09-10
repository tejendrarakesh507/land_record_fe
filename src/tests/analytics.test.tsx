import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { AnalyticsPage } from "@/pages/AnalyticsPage";

vi.mock("@/api/dashboard", () => ({ getDashboard: vi.fn().mockResolvedValue({
  totals: { documents: 5, validated: 3, needs_review: 1, human_verified: 1,
            failed_ocr: 0, processing: 0 },
  average_confidence: 80.0,
  confidence_breakdown: { ocr_confidence: 80, completeness: 85, validity: 75 },
  by_language: { eng: 4, hin: 1 },
  audit_events: 12,
  recent_records: [],
  trend: [{ date: "2026-09-08", uploads: 2, avg_confidence: 90.0 },
           { date: "2026-09-09", uploads: 3, avg_confidence: 75.0 }],
  confidence_histogram: [{ bucket: "90-100", count: 3 }, { bucket: "50-59", count: 1 },
                          { bucket: "70-79", count: 1 }],
  reviewer_workload: [{ reviewer: "rev@t.co", reviews: 2 }],
  duplicates: 1, avg_pipeline_ms: 900,
}) }));

test("analytics renders charts data and workload table", async () => {
  renderWithProviders(<AnalyticsPage />, { route: "/analytics" });
  expect(await screen.findByText(/30-day trend/i)).toBeInTheDocument();
  expect(await screen.findByText(/rev@t\.co/)).toBeInTheDocument();
  expect(await screen.findByText(/900 ms/)).toBeInTheDocument();
  expect(await screen.findByText(/confidence distribution/i)).toBeInTheDocument();
});

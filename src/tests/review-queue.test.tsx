import { act, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { ReviewQueuePage } from "@/pages/ReviewQueuePage";
import { listRecords } from "@/api/records";

const reviewer = { id: "u1", email: "rev@t.co", full_name: "Rev", role: "reviewer" as const };

vi.mock("@/api/records", () => ({
  listRecords: vi.fn().mockResolvedValue({ total: 2, items: [
    { id: "low", file_name: "noisy.png", owner_name: "X", village: "V",
      validation_status: "needs_review", average_confidence: 42.0, file_type: "png",
      file_size_bytes: 1, created_at: null },
    { id: "high", file_name: "mid.png", owner_name: "Y", village: "W",
      validation_status: "needs_review", average_confidence: 70.0, file_type: "png",
      file_size_bytes: 1, created_at: null },
  ]}),
  reviewRecord: vi.fn().mockResolvedValue({}),
}));

test("queue sorts worst-first and offers approve", async () => {
  renderWithProviders(<ReviewQueuePage />, { user: reviewer, route: "/review" });
  const names = await screen.findAllByRole("link", { name: /review/i });
  expect(names).toHaveLength(2);
  const rows = screen.getAllByRole("row");
  expect(rows[1]).toHaveTextContent("noisy.png");      // 42% before 70%
  expect(screen.getAllByRole("button", { name: /approve/i })).toHaveLength(2);
  expect(document.title).toBe("Review queue");
});

test("first load failure shows the retry card", async () => {
  vi.mocked(listRecords).mockRejectedValueOnce(new Error("offline"));
  renderWithProviders(<ReviewQueuePage />, { user: reviewer, route: "/review" });
  expect(await screen.findByText(/couldn't load the queue/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
});

test("failed background refresh keeps loaded rows visible", async () => {
  renderWithProviders(<ReviewQueuePage />, { user: reviewer, route: "/review" });
  await screen.findAllByRole("link", { name: /review/i });
  vi.mocked(listRecords).mockRejectedValueOnce(new Error("offline"));
  // Any background refetch (focus/poll) failing must not blank a loaded queue.
  act(() => { window.dispatchEvent(new Event("focus")); });
  expect(await screen.findByText("noisy.png")).toBeInTheDocument();
  expect(screen.queryByText(/couldn't load the queue/i)).not.toBeInTheDocument();
});

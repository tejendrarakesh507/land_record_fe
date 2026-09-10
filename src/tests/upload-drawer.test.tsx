import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { bulkUpload, uploadRecord, type RecordDetail } from "@/api/records";
import { UploadDrawer } from "@/components/records/UploadDrawer";

// vi.mock factories are hoisted above the imports they reference.
vi.mock("@/api/records", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  uploadRecord: vi.fn().mockResolvedValue({
    id: "new1", file_name: "doc.png", validation_status: "validated",
    average_confidence: 95.1, file_type: "png", file_size_bytes: 512,
    fields: {}, created_at: null,
  }),
  bulkUpload: vi.fn().mockResolvedValue({
    total: 2, items: [
      { id: "b1", file_name: "a.png", validation_status: "processing", file_type: "png",
        file_size_bytes: 1, fields: null, created_at: null },
      { id: "b2", file_name: "b.png", validation_status: "processing", file_type: "png",
        file_size_bytes: 1, fields: null, created_at: null },
    ],
  }),
}));

vi.mock("@/api/samples", () => ({
  listSamples: vi.fn().mockResolvedValue([{ name: "01_clean.png", size_kb: 12 }]),
}));

function png(name = "doc.png") {
  return new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], name, { type: "image/png" });
}

function sized(name: string, bytes: number) {
  return new File([new Uint8Array(bytes)], name, { type: "image/png" });
}

test("single upload shows result summary", async () => {
  renderWithProviders(<UploadDrawer open onClose={() => {}} />);
  const input = screen.getByTestId("file-input");
  await userEvent.upload(input, png());
  await userEvent.click(screen.getByRole("button", { name: /upload 1 file/i }));
  expect(await screen.findByText(/validated/i)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /open record/i })).toHaveAttribute("href", "/records/new1");
});

test("rejects bad extensions inline", async () => {
  renderWithProviders(<UploadDrawer open onClose={() => {}} />);
  await userEvent.upload(screen.getByTestId("file-input"),
    new File([new Uint8Array(4)], "virus.exe", { type: "application/octet-stream" }));
  expect(await screen.findByText(/\.exe is not allowed/i)).toBeInTheDocument();
});

test("bulk upload announces background processing", async () => {
  renderWithProviders(<UploadDrawer open onClose={() => {}} />);
  await userEvent.upload(screen.getByTestId("file-input"), [png("a.png"), png("b.png")]);
  await userEvent.click(screen.getByRole("button", { name: /upload 2 files/i }));
  await waitFor(() => expect(screen.getByText(/in the background/i)).toBeInTheDocument());
});

test("a new batch can be added after one completes", async () => {
  renderWithProviders(<UploadDrawer open onClose={() => {}} />);
  await userEvent.upload(screen.getByTestId("file-input"),
    Array.from({ length: 10 }, (_, i) => png(`f${i}.png`)));
  await userEvent.click(screen.getByRole("button", { name: /upload 10 files/i }));
  await screen.findByText(/in the background/i); // first batch finished
  await userEvent.upload(screen.getByTestId("file-input"), png("next.png"));
  await userEvent.click(screen.getByRole("button", { name: /upload 1 file/i }));
  expect(await screen.findByRole("link", { name: /open record/i }))
    .toHaveAttribute("href", "/records/new1");
});

test("batches over the whole-request body cap are trimmed with a warning", async () => {
  vi.mocked(bulkUpload).mockClear(); // earlier tests in this file call it too
  renderWithProviders(<UploadDrawer open onClose={() => {}} />);
  // Each file passes the per-file 10 MB gate, but 2 × 6 MB busts the ~11 MB request cap.
  await userEvent.upload(screen.getByTestId("file-input"),
    [sized("big1.png", 6 * 1024 * 1024), sized("big2.png", 6 * 1024 * 1024)]);
  expect(await screen.findByText(/11\.0 MB per request/i)).toBeInTheDocument();
  expect(bulkUpload).not.toHaveBeenCalled();
});

test("adding files mid-upload appends instead of replacing in-flight chips", async () => {
  let resolve!: (v: RecordDetail) => void;
  vi.mocked(uploadRecord).mockImplementation(() => new Promise((r) => { resolve = r; }));
  renderWithProviders(<UploadDrawer open onClose={() => {}} />);
  await userEvent.upload(screen.getByTestId("file-input"), png("slow.png"));
  await userEvent.click(screen.getByRole("button", { name: /upload 1 file/i }));
  // Mid-flight: the batch is uploading and the button is busy.
  await waitFor(() =>
    expect(screen.getByRole("button", { name: /upload 0 files/i })).toBeDisabled());
  await userEvent.upload(screen.getByTestId("file-input"), png("late.png"));
  // The in-flight chip survives and the new file queues alongside it.
  expect(screen.getByText("slow.png")).toBeInTheDocument();
  expect(screen.getByText("late.png")).toBeInTheDocument();
  resolve({
    id: "new1", file_name: "slow.png", validation_status: "validated",
    average_confidence: 95.1, file_type: "png", file_size_bytes: 512,
    fields: {}, created_at: null,
  });
  expect(await screen.findByRole("link", { name: /open record/i }))
    .toHaveAttribute("href", "/records/new1");
});

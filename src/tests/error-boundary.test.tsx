import { render, screen } from "@testing-library/react";
import { ErrorBoundary } from "@/components/ErrorBoundary";

function Bomb(): never { throw new Error("boom"); }
// silence React error-log noise in output
const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

test("boundary catches render errors with fallback", () => {
  render(<ErrorBoundary><Bomb /></ErrorBoundary>);
  expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /reload/i })).toBeInTheDocument();
  errSpy.mockRestore();
});

test("fallback shows the error digest", () => {
  render(<ErrorBoundary><Bomb /></ErrorBoundary>);
  expect(screen.getByText(/boom/)).toBeInTheDocument();
  errSpy.mockRestore();
});

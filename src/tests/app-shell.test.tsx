import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { AppShell } from "@/components/layout/AppShell";
import { RequireRole } from "@/auth/RequireAuth";

const operator = { id: "1", email: "o@t.co", full_name: "O", role: "operator" as const };
const reviewer = { id: "2", email: "r@t.co", full_name: "R", role: "reviewer" as const };

test("sidebar hides role-gated nav for operator", () => {
  renderWithProviders(<AppShell>content</AppShell>, { user: operator, route: "/" });
  expect(screen.getByRole("link", { name: /records/i })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /review queue/i })).not.toBeInTheDocument();
});

test("sidebar shows Review Queue (but not Admin) for reviewer", () => {
  renderWithProviders(<AppShell>content</AppShell>, { user: reviewer, route: "/" });
  expect(screen.getByRole("link", { name: /review queue/i })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();
});

test("RequireRole blocks wrong role", () => {
  renderWithProviders(
    <RequireRole roles={["admin"]}><div>secret</div></RequireRole>,
    { user: operator, route: "/" });
  expect(screen.queryByText("secret")).not.toBeInTheDocument();
});

test("topbar titles matched routes", () => {
  renderWithProviders(<AppShell>content</AppShell>, { user: operator, route: "/records" });
  expect(screen.getByRole("heading", { level: 1, name: /records/i })).toBeInTheDocument();
});

test("unmatched path is not titled Dashboard", () => {
  renderWithProviders(<AppShell>content</AppShell>, { user: operator, route: "/nope" });
  expect(screen.getByRole("heading", { level: 1, name: /not found/i })).toBeInTheDocument();
});

test("hamburger opens the drawer with the same nav", async () => {
  renderWithProviders(<AppShell>content</AppShell>, { user: operator, route: "/" });
  screen.getByRole("button", { name: /open menu/i }).click();
  const drawer = await screen.findByRole("dialog");
  expect(drawer).toHaveTextContent("Dashboard");
  expect(drawer).toHaveTextContent("Records");
});

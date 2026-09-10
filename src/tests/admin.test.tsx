import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { AdminPage } from "@/pages/AdminPage";

const admin = { id: "u1", email: "admin@t.co", full_name: "Admin", role: "admin" as const };

vi.mock("@/api/users", () => ({
  listUsers: vi.fn().mockResolvedValue([
    { id: "u1", email: "admin@t.co", full_name: "Admin", role: "admin", is_active: true,
      created_at: null, last_login_at: null },
    { id: "u2", email: "rev@t.co", full_name: "Rev", role: "reviewer", is_active: false,
      created_at: null, last_login_at: null },
  ]),
  createUser: vi.fn().mockResolvedValue({}),
  updateUser: vi.fn().mockResolvedValue({}),
}));

test("user table lists users with roles and status", async () => {
  renderWithProviders(<AdminPage />, { user: admin, route: "/admin" });
  expect(await screen.findByText("rev@t.co")).toBeInTheDocument();
  expect(screen.getByText(/inactive/i)).toBeInTheDocument();
  expect(screen.getByText(/\(you\)/i)).toBeInTheDocument();
});

test("create user dialog enforces password policy", async () => {
  renderWithProviders(<AdminPage />, { user: admin, route: "/admin" });
  await userEvent.click(await screen.findByRole("button", { name: /new user/i }));
  await userEvent.type(screen.getByLabelText(/email/i), "x@y.z");
  await userEvent.type(screen.getByLabelText(/full name/i), "X");
  await userEvent.type(screen.getByLabelText(/^password/i), "short");
  await userEvent.click(screen.getByRole("button", { name: /create/i }));
  expect(await screen.findByText(/at least 10/i)).toBeInTheDocument();
});

test("reset password dialog enforces password policy", async () => {
  renderWithProviders(<AdminPage />, { user: admin, route: "/admin" });
  await userEvent.click(await screen.findByRole("button", { name: /actions for rev/i }));
  await userEvent.click(await screen.findByRole("menuitem", { name: /reset password/i }));
  await userEvent.type(await screen.findByLabelText(/new password/i), "short");
  await userEvent.click(await screen.findByRole("button", { name: /^reset password/i }));
  expect(await screen.findByText(/at least 10/i)).toBeInTheDocument();
});

test("cancelling the reset dialog clears the typed password for the next target", async () => {
  renderWithProviders(<AdminPage />, { user: admin, route: "/admin" });
  await userEvent.click(await screen.findByRole("button", { name: /actions for rev/i }));
  await userEvent.click(await screen.findByRole("menuitem", { name: /reset password/i }));
  await userEvent.type(await screen.findByLabelText(/new password/i), "leaked-secret-1");
  await userEvent.click(await screen.findByRole("button", { name: /cancel/i }));

  // Reopen for a different user (Admin, u1): nothing prefilled.
  await userEvent.click(await screen.findByRole("button", { name: /actions for admin/i }));
  await userEvent.click(await screen.findByRole("menuitem", { name: /reset password/i }));
  expect(await screen.findByLabelText(/new password/i)).toHaveValue("");
});

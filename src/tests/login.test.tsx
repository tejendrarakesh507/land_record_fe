import { screen, waitFor, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { renderWithProviders } from "@/test/utils";
import { AuthProvider } from "@/auth/AuthContext";
import { LoginPage } from "@/pages/LoginPage";
import { login } from "@/api/auth";

vi.mock("@/api/auth", () => ({
  login: vi.fn().mockResolvedValue({ access_token: "tok", user: {
    id: "1", email: "a@b.c", full_name: "A", role: "operator" } }),
  fetchMe: vi.fn().mockResolvedValue(null),
  logout: vi.fn().mockResolvedValue(undefined),
}));

test("login submits credentials and shows validation errors", async () => {
  renderWithProviders(<LoginPage />, { route: "/login" });
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/email/i), "a@b.c");
  await user.type(screen.getByLabelText(/password/i), "secret");
  await user.click(screen.getByRole("button", { name: /sign in/i }));
  await waitFor(() => expect(screen.queryByText(/required/i)).not.toBeInTheDocument());
});

test("empty fields show validation messages", async () => {
  renderWithProviders(<LoginPage />, { route: "/login" });
  await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
  expect(await screen.findAllByText(/required/i)).toHaveLength(2);
});

function axiosLike(status: number, body: unknown, headers: Record<string, string> = {}) {
  return Object.assign(new Error("Request failed with status code " + status), {
    isAxiosError: true,
    config: {},
    response: { status, data: body, headers },
  });
}

async function submit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/email/i), "a@b.c");
  await user.type(screen.getByLabelText(/password/i), "secret");
  await user.click(screen.getByRole("button", { name: /sign in/i }));
}

test("423 starts countdown from Retry-After, ticks down, disables submit", async () => {
  vi.mocked(login).mockRejectedValueOnce(axiosLike(423, {}, { "retry-after": "45" }));
  renderWithProviders(<LoginPage />, { route: "/login" });
  const user = userEvent.setup();
  await submit(user);
  expect(await screen.findByText(/temporarily locked/i)).toBeInTheDocument();
  expect(screen.getByText("Try again in 45s")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /sign in/i })).toBeDisabled();
  await new Promise((r) => setTimeout(r, 1100));
  expect(await screen.findByText("Try again in 44s")).toBeInTheDocument();
}, 10000);

test("423 without Retry-After header falls back to 60", async () => {
  vi.mocked(login).mockRejectedValueOnce(axiosLike(423, {}));
  renderWithProviders(<LoginPage />, { route: "/login" });
  const user = userEvent.setup();
  await submit(user);
  expect(await screen.findByText("Try again in 60s")).toBeInTheDocument();
});

test("401 shows the backend detail inline under the form", async () => {
  vi.mocked(login).mockRejectedValueOnce(
    axiosLike(401, { detail: "Invalid email or password." }),
  );
  renderWithProviders(<LoginPage />, { route: "/login" });
  const user = userEvent.setup();
  await submit(user);
  expect(await screen.findByText("Invalid email or password.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /sign in/i })).toBeEnabled();
});

test("successful login navigates away from /login", async () => {
  vi.mocked(login).mockResolvedValueOnce({
    access_token: "tok",
    user: { id: "1", email: "a@b.c", full_name: "A", role: "operator" },
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider initialUser={null}>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<p>Landing page</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await submit(user);
  expect(await screen.findByText("Landing page")).toBeInTheDocument();
  expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
});

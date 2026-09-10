import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { type AuthContextValue, AuthProvider } from "@/auth/AuthContext"; // created in T3; until then a local stub
import type { ReactElement } from "react";

export function renderWithProviders(
  ui: ReactElement,
  { user = null, route = "/" }: { user?: AuthContextValue["user"] | null; route?: string } = {},
) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider initialUser={user}>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            {/* Param routes used by pages under test; everything else falls through. */}
            <Route path="/records/:id" element={ui} />
            <Route path="*" element={ui} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

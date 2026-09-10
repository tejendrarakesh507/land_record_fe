import { lazy, Suspense } from "react";
import { Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "@/auth/AuthContext";
import { RequireAuth, RequireRole } from "@/auth/RequireAuth";
import { AppShell } from "@/components/layout/AppShell";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Spinner } from "@/components/ui";

const LoginPage = lazy(() =>
  import("@/pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const DashboardPage = lazy(() =>
  import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const RecordsPage = lazy(() =>
  import("@/pages/RecordsPage").then((m) => ({ default: m.RecordsPage })));
const RecordDetailPage = lazy(() =>
  import("@/pages/RecordDetailPage").then((m) => ({ default: m.RecordDetailPage })));
const ReviewQueuePage = lazy(() =>
  import("@/pages/ReviewQueuePage").then((m) => ({ default: m.ReviewQueuePage })));
const AnalyticsPage = lazy(() =>
  import("@/pages/AnalyticsPage").then((m) => ({ default: m.AnalyticsPage })));
const AdminPage = lazy(() =>
  import("@/pages/AdminPage").then((m) => ({ default: m.AdminPage })));
const NotFoundPage = lazy(() =>
  import("@/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })));

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner className="size-6" />
    </div>
  );
}

export default function App() {
  // Keying the boundary by path gives every route a fresh one — a crashed page
  // can't poison the next navigation.
  const { pathname } = useLocation();
  return (
    <AuthProvider>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/login" element={<ErrorBoundary><LoginPage /></ErrorBoundary>} />
          <Route
            element={
              <RequireAuth>
                <AppShell>
                  <ErrorBoundary key={pathname}>
                    <Outlet />
                  </ErrorBoundary>
                </AppShell>
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="records" element={<RecordsPage />} />
            <Route path="records/:id" element={<RecordDetailPage />} />
            <Route
              path="review"
              element={
                <RequireRole roles={["reviewer", "admin"]}>
                  <ReviewQueuePage />
                </RequireRole>
              }
            />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route
              path="admin"
              element={
                <RequireRole roles={["admin"]}>
                  <AdminPage />
                </RequireRole>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}

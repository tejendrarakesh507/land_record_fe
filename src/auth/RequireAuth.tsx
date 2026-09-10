import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

/** Redirects to /login when no session settles; renders nothing while hydrating. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user == null) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

/** Same as RequireAuth plus a role gate; wrong role gets a 403 page. */
export function RequireRole({ roles, children }: { roles: string[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user == null) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
        <p className="text-4xl font-semibold text-ink">403</p>
        <p className="mt-2 text-sm text-ink-2">
          You don't have permission to view this page.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { setAccessToken, onUnauthorized } from "@/api/client";
import * as authApi from "@/api/auth";
import type { User } from "@/api/auth";

export interface AuthContextValue {
  user: User | null;
  /** True until the session hydration (fetchMe) settles; guards wait on it. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue>(
  { user: null, loading: false, login: async () => {}, logout: async () => {} },
);

export function AuthProvider({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: User | null;
}) {
  const [user, setUser] = useState<User | null>(initialUser);
  const [loading, setLoading] = useState(initialUser == null);
  const queryClient = useQueryClient();

  // Register the 401 handler once and hydrate the session when the server
  // already knows us (cookie refresh). Skipped when a user is passed in.
  useEffect(() => {
    // Drop the dead access token too, or the next request re-sends it.
    onUnauthorized(() => {
      setAccessToken(null);
      setUser(null);
    });
    if (initialUser == null) {
      authApi.fetchMe()
        .then(setUser)
        .catch(() => setUser(null))
        .finally(() => setLoading(false));
    }
  }, [initialUser]);

  async function login(email: string, password: string) {
    const data = await authApi.login(email, password);
    setAccessToken(data.access_token);
    setUser(data.user);
  }

  async function logout() {
    await authApi.logout().catch(() => {});
    setAccessToken(null);
    setUser(null);
    // A second user in this tab must not inherit the first user's cached queries.
    queryClient.clear();
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function canReview(user: User | null): boolean {
  return user?.role === "reviewer" || user?.role === "admin";
}

export function isAdmin(user: User | null): boolean {
  return user?.role === "admin";
}

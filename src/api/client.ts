import axios, { AxiosError } from "axios";

export const http = axios.create({ baseURL: "/api", withCredentials: true });

let accessToken: string | null = null;
let unauthorizedCb: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function onUnauthorized(cb: () => void) {
  unauthorizedCb = cb;
}

http.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshing: Promise<void> | null = null;

http.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as (typeof error.config & { _retried?: boolean }) | undefined;
    // Only the credential endpoints never retry: a login 401 is a wrong
    // password (retrying would loop), and refreshing-on-refresh is nonsense.
    // /auth/me MUST refresh+retry — it is the reload-time session hydration.
    const isAuthCall = original?.url === "/auth/login" || original?.url === "/auth/refresh";
    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      refreshing ??= axios
        .post("/api/auth/refresh", {}, { withCredentials: true })
        .then((r) => { accessToken = r.data.access_token; })
        .finally(() => { refreshing = null; });
      try {
        await refreshing;
      } catch {
        unauthorizedCb?.();
        return Promise.reject(error);
      }
      return http(original);
    }
    return Promise.reject(error);
  },
);

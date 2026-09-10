import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { http, onUnauthorized, setAccessToken } from "@/api/client";

// The interceptor is exercised through the real `http` instance with a mocked
// axios adapter — no network, no refactor of client.ts, public API unchanged.
// `script` is consumed one status per adapter call: the first 401 triggers the
// refresh, any later statuses are the retry's responses.
type Adapter = (config: InternalAxiosRequestConfig) => Promise<AxiosResponse>;

let script: number[] = [];
const adapterCalls: InternalAxiosRequestConfig[] = [];

function settle(status: number, config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const response = { status, statusText: "", headers: {}, config, data: { detail: "x" } } as AxiosResponse;
  if (status < 400) return Promise.resolve(response);
  const code = status < 500 ? AxiosError.ERR_BAD_REQUEST : AxiosError.ERR_BAD_RESPONSE;
  return Promise.reject(
    new AxiosError(`Request failed with status code ${status}`, code, config, {}, response),
  );
}

const adapter: Adapter = (config) => {
  adapterCalls.push(config);
  return settle(script.shift() ?? 200, config);
};

const refreshResponse = { data: { access_token: "new-token" } } as AxiosResponse;

async function rejectionOf(p: Promise<unknown>): Promise<AxiosError> {
  return p.then(
    () => {
      throw new Error("expected the request to reject");
    },
    (e) => e as AxiosError,
  );
}

describe("auth refresh interceptor", () => {
  beforeEach(() => {
    http.defaults.adapter = adapter;
    adapterCalls.length = 0;
    script = [];
    setAccessToken("old-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setAccessToken(null);
    onUnauthorized(() => {});
  });

  test("retry after successful refresh propagates the retry error and does NOT log out", async () => {
    script = [401, 500];
    const postSpy = vi.spyOn(axios, "post").mockResolvedValue(refreshResponse);
    const onUnauth = vi.fn();
    onUnauthorized(onUnauth);

    const err = await rejectionOf(http.get("/records"));

    expect(err).toBeInstanceOf(AxiosError);
    expect(err.response?.status).toBe(500); // the retry's real error, not the original 401
    expect(onUnauth).not.toHaveBeenCalled(); // a 500 after a good refresh is not an auth failure
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith("/api/auth/refresh", {}, { withCredentials: true });
    expect(adapterCalls).toHaveLength(2); // original + exactly one retry
    expect(adapterCalls[1].headers?.Authorization).toBe("Bearer new-token");
  });

  test("refresh failure calls onUnauthorized and rejects with the original 401", async () => {
    script = [401];
    vi.spyOn(axios, "post").mockRejectedValue(new AxiosError("refresh failed"));
    const onUnauth = vi.fn();
    onUnauthorized(onUnauth);

    const err = await rejectionOf(http.get("/records"));

    expect(err).toBeInstanceOf(AxiosError);
    expect(err.response?.status).toBe(401);
    expect(onUnauth).toHaveBeenCalledTimes(1);
    expect(adapterCalls).toHaveLength(1); // no retry when the refresh itself failed
  });

  test("does not refresh or retry for /auth/login", async () => {
    script = [401];
    const postSpy = vi.spyOn(axios, "post").mockResolvedValue(refreshResponse);
    const onUnauth = vi.fn();
    onUnauthorized(onUnauth);

    const err = await rejectionOf(http.post("/auth/login", {}));

    expect(err.response?.status).toBe(401);
    expect(postSpy).not.toHaveBeenCalled();
    expect(onUnauth).not.toHaveBeenCalled();
    expect(adapterCalls).toHaveLength(1);
  });

  // /auth/me is the reload-time session hydration: its 401 must refresh and
  // retry, or a persisted deep link boots the user to /login.
  test("refreshes and retries a 401 on /auth/me (session hydration)", async () => {
    script = [401, 200];
    const postSpy = vi.spyOn(axios, "post").mockResolvedValue(refreshResponse);
    const onUnauth = vi.fn();
    onUnauthorized(onUnauth);

    const res = await http.get("/auth/me");

    expect(res.status).toBe(200); // the retry, carrying the fresh token
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith("/api/auth/refresh", {}, { withCredentials: true });
    expect(adapterCalls).toHaveLength(2); // original + exactly one retry
    expect(adapterCalls[1].headers?.Authorization).toBe("Bearer new-token");
    expect(onUnauth).not.toHaveBeenCalled();
  });

  test("parallel 401s share one refresh (single-flight)", async () => {
    script = [401, 401, 200, 200];
    let resolveRefresh!: (value: AxiosResponse) => void;
    const postSpy = vi
      .spyOn(axios, "post")
      .mockReturnValue(new Promise<AxiosResponse>((res) => (resolveRefresh = res)));
    const onUnauth = vi.fn();
    onUnauthorized(onUnauth);

    const p1 = http.get("/records");
    const p2 = http.get("/records");

    await vi.waitFor(() => expect(postSpy).toHaveBeenCalledTimes(1));
    resolveRefresh(refreshResponse);

    await expect(p1).resolves.toMatchObject({ status: 200 });
    await expect(p2).resolves.toMatchObject({ status: 200 });
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(onUnauth).not.toHaveBeenCalled();
  });
});

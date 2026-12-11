import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * 실제 백엔드를 부르는 통로(client.ts)의 토큰 처리. 주소는 빌드할 때 박히는 값이라
 * 환경 변수를 넣은 뒤 모듈을 새로 불러온다.
 */

const KEY = "food-truck-on:session";

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => void map.delete(k),
    setItem: (k, v) => void map.set(k, String(v)),
  };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function savedTokens() {
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as { access_token: string; refresh_token: string }) : null;
}

async function loadClient() {
  vi.resetModules();
  return import("./client");
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test/");
  vi.stubGlobal("localStorage", memoryStorage());
  vi.stubGlobal("window", new EventTarget());
  localStorage.setItem(
    KEY,
    JSON.stringify({
      access_token: "old-access",
      refresh_token: "old-refresh",
      user: { id: 1, nickname: "달인" },
      provider: "kakao",
    }),
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("apiFetch", () => {
  it("주소 끝 슬래시를 떼고 /api/v1을 붙이며, 토큰을 Authorization에 싣는다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, { ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    const { apiFetch, realApi } = await loadClient();

    expect(realApi).toBe(true);
    await apiFetch("/food-trucks/me");

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe("https://api.example.test/api/v1/food-trucks/me");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer old-access");
  });

  it("401이면 토큰을 한 번 새로 받아 저장하고 같은 요청을 다시 보낸다", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(401, { error: { code: "UNAUTHORIZED", message: "만료" } }))
      .mockResolvedValueOnce(json(200, { access_token: "new-access", refresh_token: "new-refresh" }))
      .mockResolvedValueOnce(json(200, { id: 7 }));
    vi.stubGlobal("fetch", fetchMock);
    const { apiFetch } = await loadClient();

    await expect(apiFetch("/food-trucks/me")).resolves.toEqual({ id: 7 });

    const refreshCall = fetchMock.mock.calls[1] as [URL, RequestInit];
    expect(refreshCall[0].toString()).toContain("/api/v1/auth/refresh");
    expect(JSON.parse(refreshCall[1].body as string)).toEqual({ refresh_token: "old-refresh" });
    const retry = fetchMock.mock.calls[2] as [URL, RequestInit];
    expect((retry[1].headers as Record<string, string>).Authorization).toBe("Bearer new-access");
    expect(savedTokens()).toMatchObject({ access_token: "new-access", refresh_token: "new-refresh" });
  });

  it("동시에 401을 받아도 재발급은 한 번만 보낸다 — 백엔드는 재발급마다 앞 토큰을 무효로 만든다", async () => {
    const fetchMock = vi.fn((url: URL, init?: RequestInit) => {
      if (url.pathname.endsWith("/auth/refresh")) {
        return Promise.resolve(json(200, { access_token: "new-access", refresh_token: "new-refresh" }));
      }
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization;
      return Promise.resolve(auth === "Bearer new-access" ? json(200, { ok: true }) : json(401, {}));
    });
    vi.stubGlobal("fetch", fetchMock);
    const { apiFetch } = await loadClient();

    await Promise.all([apiFetch("/a"), apiFetch("/b"), apiFetch("/c")]);

    const refreshCalls = fetchMock.mock.calls.filter(([url]) =>
      (url as URL).pathname.endsWith("/auth/refresh"),
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("재발급도 거절되면 세션을 지우고 UNAUTHORIZED를 던진다", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(json(401, {}))
        .mockResolvedValueOnce(json(401, { error: { code: "UNAUTHORIZED", message: "무효" } })),
    );
    const { apiFetch } = await loadClient();

    await expect(apiFetch("/food-trucks/me")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(savedTokens()).toBeNull();
  });

  it("재발급하려는데 서버가 답하지 않으면 세션은 두고 NETWORK_ERROR를 던진다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(json(401, {})).mockRejectedValueOnce(new Error("offline")),
    );
    const { apiFetch } = await loadClient();

    await expect(apiFetch("/food-trucks/me")).rejects.toMatchObject({ code: "NETWORK_ERROR" });
    expect(savedTokens()).toMatchObject({ access_token: "old-access" });
  });

  it("로그인 없이 부르는 요청(auth: false)은 토큰을 싣지 않고 401이어도 재발급하지 않는다", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(json(401, { error: { code: "UNAUTHORIZED", message: "코드 무효" } }));
    vi.stubGlobal("fetch", fetchMock);
    const { apiFetch } = await loadClient();

    await expect(
      apiFetch("/auth/social", { method: "POST", auth: false, body: {} }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("204는 본문 없이 끝난다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    const { apiFetch } = await loadClient();
    await expect(apiFetch("/auth/logout", { method: "POST" })).resolves.toBeUndefined();
  });

  it("서버 오류는 명세의 error.code를 그대로 던진다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(json(409, { error: { code: "CONFLICT", message: "이미 있음" } })),
    );
    const { apiFetch } = await loadClient();
    await expect(apiFetch("/food-trucks", { method: "POST", body: {} })).rejects.toMatchObject({
      code: "CONFLICT",
      message: "이미 있음",
    });
  });
});

describe("realApi", () => {
  it("주소가 비어 있으면 목데이터를 쓴다", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    const { realApi } = await loadClient();
    expect(realApi).toBe(false);
  });
});

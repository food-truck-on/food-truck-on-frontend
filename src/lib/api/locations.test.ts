import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * 위치·영업시간·고정을 실제 백엔드로 보낼 때의 주소와 본문.
 * 백엔드 주소는 빌드할 때 박히는 값이라 환경 변수를 넣은 뒤 모듈을 새로 불러온다.
 */

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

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

async function loadLocations() {
  vi.resetModules();
  return import("./locations");
}

type Call = { url: string; method: string; body: unknown };

function stubFetch(responses: Response[]): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        method: init?.method ?? "GET",
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      const next = responses.shift();
      if (!next) throw new Error("예상하지 못한 요청");
      return next;
    }),
  );
  return calls;
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
  vi.stubGlobal("localStorage", memoryStorage());
  vi.stubGlobal("window", new EventTarget());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("setLocationFavorite — LOCATION-5", () => {
  it("PATCH로 바꿀 값을 보내고 id·is_favorite만 돌려준다", async () => {
    const calls = stubFetch([
      json(200, { id: 9, name: "망원역", address: "망원역 2번 출구", latitude: 37.5, longitude: 126.9, is_favorite: true }),
    ]);
    const { setLocationFavorite } = await loadLocations();

    await expect(setLocationFavorite(3, 9, true)).resolves.toEqual({ id: 9, is_favorite: true });
    expect(calls).toEqual([
      {
        url: "https://api.example.test/api/v1/food-trucks/3/locations/9/favorite",
        method: "PATCH",
        body: { is_favorite: true },
      },
    ]);
  });
});

describe("setSessionHours — 영업시간만 바꾸는 API가 없어 위치 설정에 함께 보낸다", () => {
  it("공유 페이지 API로 오늘 좌표를 받아 PUT /sessions/:id/location에 영업시간과 함께 보낸다", async () => {
    const calls = stubFetch([
      json(200, { name: "달인", location_label: "망원역 2번 출구", latitude: 37.556, longitude: 126.91, status: "READY" }),
      json(200, {
        session_id: 7,
        location_label: "망원역 2번 출구",
        latitude: 37.556,
        longitude: 126.91,
        open_time: "11:00",
        close_time: "20:00",
      }),
    ]);
    const { setSessionHours } = await loadLocations();

    await expect(setSessionHours(7, { open_time: "11:00", close_time: "20:00" }, "abc123")).resolves.toEqual({
      session_id: 7,
      open_time: "11:00",
      close_time: "20:00",
    });
    expect(calls[0]).toMatchObject({ url: "https://api.example.test/api/v1/customer/food-trucks/abc123", method: "GET" });
    expect(calls[1]).toEqual({
      url: "https://api.example.test/api/v1/sessions/7/location",
      method: "PUT",
      body: {
        location_id: null,
        latitude: 37.556,
        longitude: 126.91,
        location_label: "망원역 2번 출구",
        open_time: "11:00",
        close_time: "20:00",
      },
    });
  });

  it("오늘 위치가 없으면 저장 요청을 보내지 않고 LOCATION_REQUIRED", async () => {
    const calls = stubFetch([
      json(200, { name: "달인", location_label: null, latitude: null, longitude: null, status: null }),
    ]);
    const { setSessionHours, isLocationRequiredError } = await loadLocations();

    const error = await setSessionHours(7, { open_time: "11:00", close_time: "20:00" }, "abc123").catch((e) => e);
    expect(isLocationRequiredError(error)).toBe(true);
    expect(calls).toHaveLength(1);
  });
});

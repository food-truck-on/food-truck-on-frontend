import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * 손님 주변 트럭(lib/api/nearby.ts). 백엔드 주소가 있으면 목데이터를 쓰지 않는다(2026-12-12).
 * 운영에서 DB 트럭을 지워도 목 트럭이 보이던 일을 막는다.
 */

const HERE = { lat: 37.5571, lng: 126.9245 };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

/** 백엔드 주소를 넣고 fetch를 주어진 응답으로 바꾼 뒤 모듈을 새로 읽는다 */
async function withApi(response: Response) {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  vi.resetModules();
  const mod = await import("./nearby");
  return { ...mod, fetchMock };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const apiTruck = {
  id: 7,
  share_slug: "real-truck-a1b2c3",
  name: "진짜 트럭",
  status: "open",
  location_label: null,
  open_time: "11:00",
  close_time: "20:00",
  distance_m: 230,
  latitude: 37.558,
  longitude: 126.925,
};

describe("getNearbyTrucks — 실제 API", () => {
  it("위치가 없으면 서버를 부르지 않고 빈 목록이다(백엔드는 위치 없으면 400)", async () => {
    const { getNearbyTrucks, fetchMock } = await withApi(json({}));

    await expect(getNearbyTrucks(null)).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("위치와 반경을 쿼리로 보내고 응답을 화면 모양으로 옮긴다", async () => {
    const { getNearbyTrucks, fetchMock, NEARBY_RADIUS_M } = await withApi(
      json({ total: 1, open_count: 1, food_trucks: [apiTruck] }),
    );

    const trucks = await getNearbyTrucks(HERE);

    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.pathname).toBe("/api/v1/customer/food-trucks/nearby");
    expect(url.searchParams.get("lat")).toBe(String(HERE.lat));
    expect(url.searchParams.get("lng")).toBe(String(HERE.lng));
    expect(url.searchParams.get("radius")).toBe(String(NEARBY_RADIUS_M));
    expect(trucks).toEqual([
      {
        id: 7,
        name: "진짜 트럭",
        share_slug: "real-truck-a1b2c3",
        status: "open",
        location_label: "",
        open_time: "11:00",
        close_time: "20:00",
        distance_m: 230,
        latitude: 37.558,
        longitude: 126.925,
      },
    ]);
  });

  it("DB에 트럭이 없으면 빈 목록이다 — 목데이터로 채우지 않는다", async () => {
    const { getNearbyTrucks } = await withApi(json({ total: 0, open_count: 0, food_trucks: [] }));

    await expect(getNearbyTrucks(HERE)).resolves.toEqual([]);
  });

  it("알 수 없는 모양의 응답은 INVALID_RESPONSE다", async () => {
    const { getNearbyTrucks } = await withApi(json({ food_trucks: [{ id: "x" }] }));

    await expect(getNearbyTrucks(HERE)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });
});

describe("getNearbyTruckDetail — 실제 API", () => {
  it("없는 트럭(404)이면 null이다", async () => {
    const { getNearbyTruckDetail, fetchMock } = await withApi(
      json({ error: { code: "NOT_FOUND", message: "없음" } }, 404),
    );

    await expect(getNearbyTruckDetail("takoyaki-dalin", "normal")).resolves.toBeNull();
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "/api/v1/customer/food-trucks/takoyaki-dalin",
    );
  });

  it("404가 아닌 오류는 그대로 던진다", async () => {
    const { getNearbyTruckDetail } = await withApi(
      json({ error: { code: "INTERNAL_SERVER_ERROR", message: "오류" } }, 500),
    );

    await expect(getNearbyTruckDetail("real-truck-a1b2c3", "normal")).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
    });
  });
});

describe("백엔드 주소가 없을 때(로컬 개발)", () => {
  it("목데이터를 쓰고 서버를 부르지 않는다", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.resetModules();
    const { getNearbyTruckDetail } = await import("./nearby");

    const truck = await getNearbyTruckDetail("takoyaki-dalin", "normal");

    expect(truck).not.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

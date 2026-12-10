import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./error";
import {
  fetchSharedTruck,
  isUnreachableError,
  toSharedTruck,
  type TruckDetailResponse,
} from "./customer";

function response(overrides: Partial<TruckDetailResponse> = {}): TruckDetailResponse {
  return {
    id: 7,
    name: "타코야끼 달인",
    description: null,
    status: "open",
    location_label: "홍대입구역 3번 출구 앞",
    open_time: "16:00",
    close_time: null,
    distance_m: null,
    latitude: 37.5577,
    longitude: 126.9248,
    menus: [{ id: 1, name: "타코야끼 8알", price: 5000, is_sold_out: false }],
    ...overrides,
  };
}

describe("toSharedTruck", () => {
  it("영업 중 · 준비 중은 그대로 옮긴다", () => {
    expect(toSharedTruck(response({ status: "open" })).status).toBe("open");
    expect(toSharedTruck(response({ status: "preparing", open_time: null })).status).toBe(
      "preparing",
    );
  });

  it("오늘 세션이 없으면(null) 그대로 '오늘은 쉬어요'다", () => {
    const truck = toSharedTruck(
      response({ status: null, location_label: null, open_time: null, latitude: null, longitude: null }),
    );
    expect(truck.status).toBeNull();
  });

  it("closed는 시간과 관계없이 영업 종료다 — 쉬는 날로 추측하지 않는다", () => {
    expect(toSharedTruck(response({ status: "closed", open_time: null })).status).toBe("closed");
    expect(toSharedTruck(response({ status: "closed", open_time: "10:00" })).status).toBe("closed");
  });

  it("메뉴는 화면이 쓰는 네 칸만 옮긴다", () => {
    const extra = { id: 1, name: "타코야끼 8알", price: 5000, is_sold_out: true, secret: "x" };
    const truck = toSharedTruck(response({ menus: [extra] }));
    expect(truck.menus).toEqual([{ id: 1, name: "타코야끼 8알", price: 5000, is_sold_out: true }]);
  });
});

describe("fetchSharedTruck — 부르면 안 되는 슬러그", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("빈 값 · '.' · '..' · 예약된 이름 · 너무 긴 값은 서버를 부르지 않고 없는 트럭으로 본다", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    for (const slug of ["", ".", "..", "nearby", "가".repeat(101)]) {
      await expect(fetchSharedTruck(slug)).resolves.toBeNull();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("서버가 답하지 않으면 NETWORK_ERROR를 던진다 — 화면은 이걸 보고 기다리는 화면을 그린다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));

    const error = await fetchSharedTruck("some-truck").catch((e: unknown) => e);
    expect(isUnreachableError(error)).toBe(true);
  });

  it("404는 없는 트럭이다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    await expect(fetchSharedTruck("some-truck")).resolves.toBeNull();
  });

  it("서버가 오류로 답하면 그 code를 던진다. 답하지 않은 것과 구분된다", async () => {
    const body = JSON.stringify({ error: { code: "INTERNAL_SERVER_ERROR", message: "x" } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status: 500 })));

    const error = await fetchSharedTruck("some-truck").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(isUnreachableError(error)).toBe(false);
  });

  it("status가 null인 응답(오늘 쉬는 트럭)도 받아들인다", async () => {
    const body = JSON.stringify(
      response({ status: null, location_label: null, open_time: null, latitude: null, longitude: null }),
    );
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status: 200 })));

    const truck = await fetchSharedTruck("some-truck");
    expect(truck?.status).toBeNull();
    expect(truck?.name).toBe("타코야끼 달인");
  });

  it("모양이 다른 응답은 그리지 않고 오류로 본다", async () => {
    const body = JSON.stringify({ id: "문자열", name: 1 });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status: 200 })));

    const error = await fetchSharedTruck("some-truck").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe("INVALID_RESPONSE");
  });
});

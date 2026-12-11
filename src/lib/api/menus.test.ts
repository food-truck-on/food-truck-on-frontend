import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* 메뉴 API의 주소·메서드·본문. 백엔드 주소는 빌드할 때 박히는 값이라 환경 변수를 넣은 뒤 모듈을 새로 불러온다 */

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

type Call = { url: string; method: string; body: unknown };

function stubFetch(response: Response): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        method: init?.method ?? "GET",
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      return response;
    }),
  );
  return calls;
}

async function loadMenus() {
  vi.resetModules();
  return import("./menus");
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
  vi.stubGlobal("window", new EventTarget());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("메뉴 API", () => {
  it("품절은 MENU-6 — PUT, 본문 없음", async () => {
    const calls = stubFetch(json(200, { id: 4, name: "떡볶이", is_sold_out: true, sold_out_date: "2026-12-12" }));
    const { toggleSoldOut } = await loadMenus();
    await expect(toggleSoldOut(3, 4)).resolves.toMatchObject({ id: 4, is_sold_out: true });
    expect(calls).toEqual([
      { url: "https://api.example.test/api/v1/food-trucks/3/menus/4/sold-out", method: "PUT", body: undefined },
    ]);
  });

  it("추가는 MENU-2 — 이름·가격만 보낸다", async () => {
    const calls = stubFetch(json(201, { id: 5, name: "어묵", price: 3000, is_sold_out: false, is_active: true }));
    const { addMenu } = await loadMenus();
    await addMenu(3, { name: "어묵", price: 3000 });
    expect(calls).toEqual([
      { url: "https://api.example.test/api/v1/food-trucks/3/menus", method: "POST", body: { name: "어묵", price: 3000 } },
    ]);
  });

  it("어제 메뉴는 MENU-5 — 세션 주소로 POST", async () => {
    const calls = stubFetch(json(200, { imported_count: 0, menus: [] }));
    const { importYesterdayMenus } = await loadMenus();
    await expect(importYesterdayMenus(7)).resolves.toEqual({ imported_count: 0, menus: [] });
    expect(calls[0]).toMatchObject({
      url: "https://api.example.test/api/v1/sessions/7/menus/import-yesterday",
      method: "POST",
    });
  });
});

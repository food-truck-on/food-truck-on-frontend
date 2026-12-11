import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./error";
import { isTruckExistsError, menuSummary, sessionActionMessage } from "./owner";

describe("menuSummary — 홈의 '메뉴' 줄", () => {
  it("메뉴가 여럿이면 첫 메뉴 외 N개", () => {
    const menus = [
      { id: 1, name: "타코야끼 8알" },
      { id: 2, name: "타코야끼 12알" },
      { id: 3, name: "치즈 타코야끼" },
    ];
    expect(menuSummary({ menus })).toBe("타코야끼 8알 외 2개");
  });

  it("하나면 그 이름만, 없거나 세션이 없으면 undefined(아직 정하지 않았어요)", () => {
    expect(menuSummary({ menus: [{ id: 1, name: "떡볶이" }] })).toBe("떡볶이");
    expect(menuSummary({ menus: [] })).toBeUndefined();
    expect(menuSummary(null)).toBeUndefined();
  });
});

describe("isTruckExistsError", () => {
  it("백엔드의 409 CONFLICT를 '이미 있음'으로 본다", () => {
    expect(isTruckExistsError(new ApiError("CONFLICT", "이미 등록한 푸드트럭이 있습니다."))).toBe(true);
    expect(isTruckExistsError(new ApiError("BAD_REQUEST", "x"))).toBe(false);
  });
});

describe("sessionActionMessage", () => {
  it("409면 서버가 말한 까닭을 그대로 보인다", () => {
    const error = new ApiError("CONFLICT", "영업 위치를 먼저 설정해 주세요.");
    expect(sessionActionMessage(error, "오픈")).toBe("영업 위치를 먼저 설정해 주세요.");
  });

  it("연결 문제면 연결을 확인하라고 한다", () => {
    const error = new ApiError("NETWORK_ERROR", "서버에 연결하지 못했어요");
    expect(sessionActionMessage(error, "마감")).toContain("마감하지 못했어요");
  });
});

describe("getMyFoodTruck — 실제 백엔드", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("트럭이 없으면(404) null — 화면이 등록으로 보낸다", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: "NOT_FOUND", message: "없음" } }), { status: 404 }),
      ),
    );
    vi.resetModules();
    const { getMyFoodTruck } = await import("./owner");
    await expect(getMyFoodTruck()).resolves.toBeNull();
  });
});

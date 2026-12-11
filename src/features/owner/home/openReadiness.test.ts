import { describe, expect, it } from "vitest";
import type { TodaySession } from "@/lib/api/types";
import { canOpen, openHint } from "./openReadiness";

function session(overrides: Partial<TodaySession> = {}): TodaySession {
  return {
    id: 1,
    date: "2026-12-01",
    status: "preparing",
    location_label: "홍대입구역 3번 출구 앞",
    menu_count: 3,
    menus: [{ id: 1, name: "타코야끼 8알 외 2개" }],
    open_time: "16:00",
    close_time: "21:00",
    ...overrides,
  };
}

describe("canOpen", () => {
  it("위치와 메뉴가 둘 다 있어야 오픈할 수 있다", () => {
    expect(canOpen(session())).toBe(true);
    expect(canOpen(session({ location_label: "" }))).toBe(false);
    // 백엔드는 위치를 정하지 않았으면 null을 준다
    expect(canOpen(session({ location_label: null }))).toBe(false);
    expect(canOpen(session({ menu_count: 0, menus: [] }))).toBe(false);
  });

  it("영업시간은 오픈 조건이 아니다 — 아직 정해지지 않았다(product-rules.md [미정])", () => {
    expect(canOpen(session({ open_time: null, close_time: null }))).toBe(true);
  });
});

describe("openHint", () => {
  it("남은 것을 한 줄로 말한다", () => {
    expect(openHint(session({ location_label: "", menu_count: 0, menus: [] }))).toBe(
      "위치와 메뉴를 정하면 오픈할 수 있어요",
    );
    expect(openHint(session({ location_label: "" }))).toBe("위치만 정하면 오픈할 수 있어요");
    expect(openHint(session({ menu_count: 0, menus: [] }))).toBe("메뉴만 정하면 오픈할 수 있어요");
  });

  it("다 됐으면 null — 버튼이 켜진 것으로 충분하다", () => {
    expect(openHint(session())).toBeNull();
  });

  it("오늘 세션이 없으면 둘 다 남은 것으로 본다", () => {
    expect(openHint(null)).toBe("위치와 메뉴를 정하면 오픈할 수 있어요");
  });

  it("canOpen이 참이면 안내가 없고, 거짓이면 안내가 있다", () => {
    for (const s of [
      session(),
      session({ location_label: "" }),
      session({ menu_count: 0, menus: [] }),
    ]) {
      expect(openHint(s) === null).toBe(canOpen(s));
    }
  });
});

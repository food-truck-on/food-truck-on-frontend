import { describe, expect, it } from "vitest";
import type { SharedTruck } from "@/lib/api/types";
import { shareDescription, shareMessage, shareTitle, statusLabel } from "./shareText";

function truck(overrides: Partial<SharedTruck> = {}): SharedTruck {
  return {
    id: 1,
    name: "타코야끼 달인",
    status: "open",
    location_label: "홍대입구역 3번 출구 앞",
    open_time: "16:00",
    close_time: "21:00",
    distance_m: null,
    latitude: 37.5577,
    longitude: 126.9248,
    menus: [],
    ...overrides,
  };
}

/*
 * 카카오톡 미리보기에는 트럭 이름 + 오늘 위치 + 영업 상태가 담겨야 한다(product-rules.md "공유 링크").
 */
describe("카카오톡 미리보기 문구", () => {
  it("제목에 트럭 이름과 영업 상태가 들어간다", () => {
    expect(shareTitle(truck())).toBe("타코야끼 달인 · 영업 중");
    expect(shareTitle(truck({ status: "preparing" }))).toBe("타코야끼 달인 · 준비 중");
    expect(shareTitle(truck({ status: "closed" }))).toBe("타코야끼 달인 · 영업 종료");
    expect(shareTitle(truck({ status: null }))).toBe("타코야끼 달인 · 오늘은 쉬어요");
  });

  it("영업 중이면 설명에 오늘 위치와 영업시간이 들어간다", () => {
    expect(shareDescription(truck())).toBe("오늘 홍대입구역 3번 출구 앞 · 오후 4시 ~ 오후 9시");
  });

  it("영업 중인데 마감 시각을 모르면 위치만 쓴다", () => {
    expect(shareDescription(truck({ close_time: null }))).toBe("오늘 홍대입구역 3번 출구 앞");
  });

  it("준비 중이면 어디서 몇 시에 여는지 말한다", () => {
    expect(shareDescription(truck({ status: "preparing" }))).toBe(
      "오늘 홍대입구역 3번 출구 앞에서 오후 4시에 열어요",
    );
    expect(shareDescription(truck({ status: "preparing", open_time: null }))).toBe(
      "오늘 영업을 준비하고 있어요",
    );
  });

  it("상태 글자는 네 가지뿐이다", () => {
    const labels = (["open", "preparing", "closed", null] as const).map((status) =>
      statusLabel(truck({ status })),
    );
    expect(labels).toEqual(["영업 중", "준비 중", "영업 종료", "오늘은 쉬어요"]);
  });
});

describe("앱인토스 공유 메시지", () => {
  it("첫 줄은 무엇을 여는지, 둘째 줄은 링크다", () => {
    expect(shareMessage("타코야끼 달인", "https://toss.im/_m/abc")).toBe(
      "타코야끼 달인 오늘 위치 보기\nhttps://toss.im/_m/abc",
    );
  });
});

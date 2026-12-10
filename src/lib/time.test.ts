import { describe, expect, it } from "vitest";
import { formatDuration, formatHours, formatTime, minutesUntilClose, todayKst } from "./time";

/** 한국 시각 "HH:MM"의 epoch ms. 날짜는 아무 날이나 쓴다 — 함수는 시각만 본다 */
function kst(time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  // 한국은 UTC+9다. 한국 20:00 = UTC 11:00
  return Date.UTC(2026, 11, 1, hour - 9, minute);
}

describe("formatTime", () => {
  it("24시간제 글자를 오전·오후로 바꾼다", () => {
    expect(formatTime("16:00")).toBe("오후 4시");
    expect(formatTime("09:30")).toBe("오전 9시 30분");
  });

  it("자정과 정오는 12시로 쓴다", () => {
    expect(formatTime("00:00")).toBe("오전 12시");
    expect(formatTime("12:00")).toBe("오후 12시");
  });
});

describe("formatHours", () => {
  it("오픈과 마감이 둘 다 있을 때만 문구를 만든다", () => {
    expect(formatHours("16:00", "21:00")).toBe("오후 4시 ~ 오후 9시");
    expect(formatHours("16:00", null)).toBeNull();
    expect(formatHours(undefined, "21:00")).toBeNull();
  });
});

describe("minutesUntilClose", () => {
  it("마감 전이면 남은 분을 준다", () => {
    expect(minutesUntilClose(kst("20:00"), "16:00", "21:00")).toBe(60);
  });

  it("마감 시각이 됐거나 지났으면 null — 음수를 보여주지 않는다", () => {
    expect(minutesUntilClose(kst("21:00"), "16:00", "21:00")).toBeNull();
    expect(minutesUntilClose(kst("21:30"), "16:00", "21:00")).toBeNull();
  });

  it("오픈 시각을 몰라도 마감까지는 계산한다", () => {
    expect(minutesUntilClose(kst("20:30"), null, "21:00")).toBe(30);
  });

  describe("자정을 넘겨 닫는 트럭 (오후 6시 ~ 새벽 2시)", () => {
    it("자정 전에는 다음 날 새벽까지 센다", () => {
      expect(minutesUntilClose(kst("23:00"), "18:00", "02:00")).toBe(180);
    });

    it("자정을 넘긴 뒤에는 그날 새벽까지 센다", () => {
      expect(minutesUntilClose(kst("01:00"), "18:00", "02:00")).toBe(60);
    });

    it("새벽 마감이 지났으면 null", () => {
      expect(minutesUntilClose(kst("03:00"), "18:00", "02:00")).toBeNull();
    });

    it("오픈 시각보다 일찍 열었으면 그때부터 새벽 마감까지 센다", () => {
      expect(minutesUntilClose(kst("17:30"), "18:00", "02:00")).toBe(510);
    });
  });

  describe("영업시간 밖 — 마감과 오픈 중 가까운 쪽으로 본다 (오전 10시 ~ 오후 6시)", () => {
    it("마감을 안 누른 채 자정을 넘기면 null — 다음 날 마감까지 세지 않는다", () => {
      expect(minutesUntilClose(kst("00:30"), "10:00", "18:00")).toBeNull();
      expect(minutesUntilClose(kst("23:00"), "10:00", "18:00")).toBeNull();
    });

    it("오픈 시각보다 일찍 열었으면 마감까지 센다", () => {
      expect(minutesUntilClose(kst("09:30"), "10:00", "18:00")).toBe(510);
    });
  });
});

describe("formatDuration", () => {
  it("시간과 분을 필요한 만큼만 쓴다", () => {
    expect(formatDuration(40)).toBe("40분");
    expect(formatDuration(120)).toBe("2시간");
    expect(formatDuration(130)).toBe("2시간 10분");
  });
});

describe("todayKst", () => {
  it('"2026-12-01" 모양이다', () => {
    expect(todayKst()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

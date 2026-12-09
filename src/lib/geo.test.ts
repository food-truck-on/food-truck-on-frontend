import { describe, expect, it } from "vitest";
import { distanceMeters, formatDistance } from "./geo";

describe("distanceMeters", () => {
  it("같은 자리는 0이다", () => {
    const here = { lat: 37.5577, lng: 126.9248 };
    expect(distanceMeters(here, here)).toBe(0);
  });

  it("홍대입구역 3번 출구에서 연남동 입구까지는 200m 안팎이다", () => {
    const station = { lat: 37.5577, lng: 126.9248 };
    const park = { lat: 37.5592, lng: 126.9236 };
    const distance = distanceMeters(station, park);
    expect(distance).toBeGreaterThan(150);
    expect(distance).toBeLessThan(250);
  });

  it("어느 쪽에서 재도 같다", () => {
    const a = { lat: 37.5577, lng: 126.9248 };
    const b = { lat: 37.5513, lng: 126.9249 };
    expect(distanceMeters(a, b)).toBeCloseTo(distanceMeters(b, a), 6);
  });
});

describe("formatDistance", () => {
  it("1km 아래는 10m 단위로 쓴다", () => {
    expect(formatDistance(118)).toBe("120m");
    expect(formatDistance(534)).toBe("530m");
  });

  it("아주 가까워도 0m라고 하지 않는다", () => {
    expect(formatDistance(0)).toBe("10m");
    expect(formatDistance(4)).toBe("10m");
  });

  it("올림해서 1000m가 되면 1km로 쓴다", () => {
    expect(formatDistance(997)).toBe("1km");
    expect(formatDistance(1000)).toBe("1km");
  });

  it("1km부터는 소수 한 자리 km로 쓴다", () => {
    expect(formatDistance(1530)).toBe("1.5km");
    expect(formatDistance(2000)).toBe("2km");
  });
});

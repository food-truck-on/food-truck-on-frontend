import { describe, expect, it } from "vitest";
import { destinationName, directionsUrl } from "./directions";

describe("destinationName", () => {
  it("끝의 방향 말을 뗀다", () => {
    expect(destinationName("홍대입구역 3번 출구 앞")).toBe("홍대입구역 3번 출구");
    expect(destinationName("걷고싶은거리 버스킹존 옆")).toBe("걷고싶은거리 버스킹존");
  });

  it('"입구"는 지명의 일부라 떼지 않는다', () => {
    expect(destinationName("경의선숲길 연남동 입구")).toBe("경의선숲길 연남동 입구");
  });

  it("떼고 나서 비면 원래 문구를 그대로 쓴다", () => {
    expect(destinationName("앞")).toBe("앞");
  });

  it("앞뒤 공백은 없앤다", () => {
    expect(destinationName("  홍익대 정문 앞  ")).toBe("홍익대 정문");
  });
});

describe("directionsUrl", () => {
  it("좌표와 위치 문구로 카카오맵 길찾기 주소를 만든다", () => {
    const url = directionsUrl({
      location_label: "홍대입구역 3번 출구 앞",
      latitude: 37.5577,
      longitude: 126.9248,
    });
    expect(url).toBe(
      `https://map.kakao.com/link/to/${encodeURIComponent("홍대입구역 3번 출구")},37.5577,126.9248`,
    );
  });

  it("좌표나 위치 문구가 없으면 null — 버튼을 그리지 않는다", () => {
    expect(directionsUrl({ location_label: "어딘가", latitude: null, longitude: 126.9 })).toBeNull();
    expect(directionsUrl({ location_label: "어딘가", latitude: 37.5, longitude: null })).toBeNull();
    expect(directionsUrl({ location_label: null, latitude: 37.5, longitude: 126.9 })).toBeNull();
    expect(directionsUrl({ location_label: "", latitude: 37.5, longitude: 126.9 })).toBeNull();
  });
});

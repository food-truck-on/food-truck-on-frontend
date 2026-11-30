type Place = {
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
};

/**
 * 위치 문구 끝의 방향 말. 사장님이 "홍대입구역 3번 출구 앞"처럼 찾아올 수 있게 쓰는데,
 * 길찾기 목적지 이름으로는 "홍대입구역 3번 출구"까지만 쓴다(2026-11-30).
 * "입구"는 지명의 일부("연남동 입구")라 지우지 않는다.
 */
const TRAILING_DIRECTION = /\s*(앞|옆|뒤|맞은편|건너편|근처)$/;

/** "홍대입구역 3번 출구 앞" → "홍대입구역 3번 출구". 지우고 나서 비면 원래 문구 그대로 */
export function destinationName(label: string): string {
  const trimmed = label.trim().replace(TRAILING_DIRECTION, "");
  return trimmed || label.trim();
}

/**
 * 카카오맵 길찾기 링크. 앱 키 없이 열리고, 카카오맵 앱이 있으면 앱으로 넘어간다.
 * 공유 페이지와 주변 트럭 시트가 같이 쓴다. 좌표나 위치 문구가 없으면 null — 버튼을 그리지 않는다.
 *
 * 목적지 이름에는 **트럭 이름을 넣지 않는다**(2026-11-30). 전에는 "타코야끼 달인 · 홍대입구역 3번 출구 앞"이었다.
 * 길찾기 화면의 도착지 칸에는 찾아갈 장소만 있어야 읽기 쉽다.
 * 실제 목적지는 좌표로 정해지고, 이 이름은 카카오맵에 보이는 글자일 뿐이다.
 */
export function directionsUrl(place: Place): string | null {
  if (place.latitude === null || place.longitude === null || !place.location_label) {
    return null;
  }
  const label = encodeURIComponent(destinationName(place.location_label));
  return `https://map.kakao.com/link/to/${label},${place.latitude},${place.longitude}`;
}

/**
 * 좌표 계산 · 거리 표시 유틸. 손님 주변 트럭 화면이 쓴다.
 */

export type LatLng = { lat: number; lng: number };

const EARTH_RADIUS_M = 6_371_000;
const toRadians = (degree: number) => (degree * Math.PI) / 180;

/**
 * 두 좌표 사이의 직선거리(미터). 걷는 길이 아니라 지도 위 직선이다.
 * 실제 API는 서버가 계산해서 distance_m으로 준다. 목데이터만 이 함수로 만든다.
 */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/**
 * 거리 문구. 1km 아래는 10m 단위, 그 위는 소수 한 자리 km.
 *
 * 995~999m는 10m 단위로 올리면 1000m가 된다. "1000m"가 아니라 "1km"로 쓴다
 * (2026-12-01, 테스트를 붙이다 발견 — 전에는 "1000m"로 나왔다).
 *
 * @example
 * formatDistance(118)  // "120m"
 * formatDistance(997)  // "1km"
 * formatDistance(1530) // "1.5km"
 */
export function formatDistance(meters: number): string {
  const rounded = Math.max(10, Math.round(meters / 10) * 10);
  if (rounded < 1000) return `${rounded}m`;
  return `${(meters / 1000).toFixed(1).replace(/\.0$/, "")}km`;
}

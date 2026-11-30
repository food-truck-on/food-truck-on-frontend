import { distanceMeters, type LatLng } from "@/lib/geo";
import { mockFetch } from "./mockFetch";
import { mockSharedTruckEntries } from "./sharedTrucks";
import type { NearbyTruck } from "./types";

/**
 * 손님 주변 트럭(`/nearby`) 목데이터. 원본은 공유 링크 목데이터(sharedTrucks.ts)다.
 * 목록과 상세 시트(6-2)가 같은 이름·위치·영업시간을 보이게 거기서 만든다.
 *
 * 트럭은 전부 홍대입구역 둘레에 있다. 실제 위치로 찾으면 그 둘레가 아닌 한 "주변에 없어요"가 나온다.
 * 개발 중에 거리·정렬을 보려면 주소 끝에 `?at=hongdae`를 붙인다 — 위치 권한을 묻지 않고
 * 홍대입구역에 서 있는 것으로 친다(mockPositionOverride).
 *
 *   /nearby?at=hongdae       홍대입구역에서 찾은 것으로
 *   /nearby?mock=slow        3초 걸린다 → 스켈레톤
 *   /nearby?mock=error       서버 오류 → 다시 불러오기
 *   /nearby?mock=empty       주변에 트럭 0대
 */

/**
 * 이 거리 안의 트럭만 준다. **실제 API의 반경은 모른다.** 6-1 명세에 반경 칸이 없어 목데이터만 정한 값이다.
 * 걸어서 15분 안팎을 잡았다.
 */
const NEARBY_RADIUS_M = 1500;

/** `?at=hongdae`일 때 서 있는 것으로 치는 곳. 홍대입구역 9번 출구 근처(근삿값) */
const HONGDAE = { lat: 37.5571, lng: 126.9241 };

/**
 * 개발용 위치 바꿔치기. `?at=hongdae`면 그 좌표, 아니면 null.
 * **연동할 때 지운다.** 실제 손님은 실제 위치로만 찾는다.
 */
export function mockPositionOverride(): LatLng | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("at") === "hongdae"
    ? HONGDAE
    : null;
}

/**
 * 6-1. GET /api/v1/customer/food-trucks/nearby?lat=&lng= 의 목데이터.
 *
 * - 위치를 받으면: 반경 안의 트럭만, 거리를 채워서, **가까운 순**으로 준다
 * - 위치가 없으면(권한 거부·위치 없이 둘러보기): 전부 주고 거리는 null이다.
 *   **실제 6-1은 위도·경도가 없으면 400이다**(lib/api/customer.ts의 RESERVED_SLUGS 주석).
 *   "권한을 거부해도 서비스는 동작해야 한다"(product-rules.md "위치")를 지키려면
 *   위치 없이 부를 방법이 백엔드에 있어야 한다. status.md에 적어 둔다
 * - 쉬는 트럭(오늘 세션 없음)은 주지 않는다
 *
 * ?mock=empty 이면 빈 배열 — 주변에 트럭이 하나도 없는 경우.
 */
export function getNearbyTrucks(position: LatLng | null): Promise<NearbyTruck[]> {
  const trucks: NearbyTruck[] = [];

  for (const [slug, truck] of mockSharedTruckEntries()) {
    const { status, location_label, latitude, longitude } = truck;
    if (status === null || !location_label || latitude === null || longitude === null) {
      continue;
    }

    const distance = position
      ? Math.round(distanceMeters(position, { lat: latitude, lng: longitude }))
      : null;
    if (distance !== null && distance > NEARBY_RADIUS_M) continue;

    trucks.push({
      id: truck.id,
      name: truck.name,
      share_slug: slug,
      status,
      location_label,
      open_time: truck.open_time,
      close_time: truck.close_time,
      distance_m: distance,
      latitude,
      longitude,
    });
  }

  if (position) {
    trucks.sort((a, b) => (a.distance_m ?? 0) - (b.distance_m ?? 0));
  }
  return mockFetch(trucks, []);
}

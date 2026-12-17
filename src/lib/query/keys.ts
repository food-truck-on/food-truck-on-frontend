import type { LatLng } from "@/lib/geo";

/**
 * 쿼리 키를 한 곳에 모은다(frontend.md "데이터 불러오기").
 * 같은 데이터를 화면마다 다른 키로 부르면 캐시가 나뉘어서, 한 화면에서 바꾼 값이 다른 화면에 늦게 보인다.
 *
 * - 사장님 데이터는 `owner`, 손님 데이터는 `customer`로 시작한다
 * - 사장님 홈 · 위치 정하기 · 메뉴 정하기가 **같은 오늘 세션(`todaySession`)**을 본다.
 *   위치를 정하면 홈의 "위치" 줄이 다시 불러오지 않아도 바로 바뀌는 이유다
 */
export const queryKeys = {
  /** FOOD-TRUCK-1. 내 푸드트럭. 트럭이 없으면 null */
  myFoodTruck: ["owner", "foodTruck"] as const,
  /** STORE-SESSION-1. 오늘 세션. 트럭이 없으면 null */
  todaySession: ["owner", "todaySession"] as const,
  /** 오늘 팔 메뉴 목록(lib/mock/menus.ts) */
  menus: ["owner", "menus"] as const,
  /** 3-1. 자주 가는 장소 */
  savedLocations: ["owner", "savedLocations"] as const,
  /** 6-1. 주변 트럭. 위치가 바뀌면 다른 목록이다. 위치 없이 보면 null */
  nearbyTrucks: (position: LatLng | null) =>
    ["customer", "nearbyTrucks", position ? [position.lat, position.lng] : null] as const,
  /** 지도 준비(Leaflet 모듈 + 브이월드 인증키 확인). 서버 데이터가 아니다 — lib/map/vworld.ts */
  mapSdk: ["map", "vworld"] as const,
  /** 6-2. 공유 링크 트럭 상세(시트의 메뉴) */
  sharedTruck: (slug: string) => ["customer", "sharedTruck", slug] as const,
  /** 앱인토스 공유 링크(lib/platform/toss.ts createTossShareLink). 서버 데이터가 아니라 토스가 만들어 주는 링크다 */
  tossShareLink: (slug: string) => ["owner", "tossShareLink", slug] as const,
};

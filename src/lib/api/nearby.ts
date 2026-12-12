import type { LatLng } from "@/lib/geo";
import type { MockScenario } from "@/lib/mock/mockFetch";
import { getNearbyTrucks as getMockNearbyTrucks } from "@/lib/mock/nearbyTrucks";
import { getMockSharedTruck } from "@/lib/mock/sharedTrucks";
import { apiFetch, realApi } from "./client";
import { isTruckDetail, toSharedTruck } from "./customer";
import { ApiError } from "./error";
import type { NearbyTruck, SessionStatus, SharedTruck } from "./types";

/**
 * 손님 주변 트럭(`/nearby`)의 목록(6-1)과 상세 시트(6-2). 브라우저가 백엔드를 직접 부른다(2026-12-12).
 *
 * `NEXT_PUBLIC_API_BASE_URL`이 있으면 실제 백엔드, 없으면 목데이터(로컬 개발).
 * 전에는 이 화면이 백엔드 주소와 상관없이 늘 목데이터를 썼다. 그래서 운영(food-truck.cc)에서 DB의 트럭을
 * 지워도 목 트럭이 보였다. 이제 운영에서는 목데이터를 쓰지 않는다.
 *
 * 로그인 없이 부른다(`auth: false`). 손님 API는 IP마다 1분 60회로 막힌다(명세 CUSTOMER-*).
 */

/**
 * 주변 반경(m). 목데이터(lib/mock/nearbyTrucks.ts)와 같은 1.5km — 걸어서 15분 안팎.
 * 백엔드는 100~5000을 받고, 주지 않으면 1000이다.
 */
export const NEARBY_RADIUS_M = 1500;

/** CUSTOMER-1 응답의 트럭 한 칸 */
type NearbyTruckResponse = {
  id: number;
  share_slug: string;
  name: string;
  status: SessionStatus;
  location_label: string | null;
  open_time: string | null;
  close_time: string | null;
  distance_m: number;
  latitude: number;
  longitude: number;
};

function isNearbyTruck(value: unknown): value is NearbyTruckResponse {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Record<string, unknown>;
  return (
    typeof data.id === "number" &&
    typeof data.share_slug === "string" &&
    typeof data.name === "string" &&
    (data.status === "open" ||
      data.status === "preparing" ||
      data.status === "closed") &&
    typeof data.latitude === "number" &&
    typeof data.longitude === "number"
  );
}

/**
 * 6-1. GET /api/v1/customer/food-trucks/nearby?lat=&lng=&radius= — 가까운 순.
 *
 * **위치가 없으면 부르지 않고 빈 목록이다.** 백엔드는 위도·경도가 없으면 400이라,
 * 위치를 거부한 손님에게는 화면이 "위치를 켜 달라"고 안내한다(NearbyScreen).
 *
 * @throws ApiError 서버가 답하지 않거나 오류로 답하거나, 알 수 없는 모양으로 답했을 때
 */
export async function getNearbyTrucks(
  position: LatLng | null,
): Promise<NearbyTruck[]> {
  if (!realApi) return getMockNearbyTrucks(position);
  if (position === null) return [];

  const body = await apiFetch<unknown>("/customer/food-trucks/nearby", {
    auth: false,
    query: { lat: position.lat, lng: position.lng, radius: NEARBY_RADIUS_M },
  });
  const list = (body as { food_trucks?: unknown } | null)?.food_trucks;
  if (!Array.isArray(list) || !list.every(isNearbyTruck)) {
    throw new ApiError(
      "INVALID_RESPONSE",
      "서버가 알 수 없는 모양으로 답했어요",
    );
  }
  return list.map(toNearbyTruck);
}

/** 백엔드 한 칸을 화면이 쓰는 모양으로. 위치 이름이 없으면(null) 빈 글자로 둔다 */
export function toNearbyTruck(data: NearbyTruckResponse): NearbyTruck {
  return {
    id: data.id,
    name: data.name,
    share_slug: data.share_slug,
    status: data.status,
    location_label: data.location_label ?? "",
    open_time: data.open_time,
    close_time: data.close_time,
    distance_m: data.distance_m,
    latitude: data.latitude,
    longitude: data.longitude,
  };
}

/**
 * 6-2. GET /api/v1/customer/food-trucks/:shareSlug — 시트의 메뉴를 채운다. 없는 트럭이면 null.
 * 응답 검사와 변환은 공유 페이지(lib/api/customer.ts)와 같다.
 *
 * @param scenario `?mock=` 값. 목데이터일 때만 듣는다
 * @throws ApiError 서버가 답하지 않거나 404가 아닌 오류를 줬거나, 알 수 없는 모양으로 답했을 때
 */
export async function getNearbyTruckDetail(
  slug: string,
  scenario: MockScenario,
): Promise<SharedTruck | null> {
  if (!realApi) return getMockSharedTruck(slug, scenario);

  let body: unknown;
  try {
    body = await apiFetch<unknown>(
      `/customer/food-trucks/${encodeURIComponent(slug)}`,
      {
        auth: false,
      },
    );
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return null;
    throw error;
  }
  if (!isTruckDetail(body)) {
    throw new ApiError(
      "INVALID_RESPONSE",
      "서버가 알 수 없는 모양으로 답했어요",
    );
  }
  return toSharedTruck(body);
}

import * as mockLocations from "@/lib/mock/locations";
import * as mockSessions from "@/lib/mock/sessions";
import { apiFetch, realApi } from "./client";
import { ApiError } from "./error";
import type {
  LocationFavoriteResult,
  SavedLocation,
  SessionHoursRequest,
  SessionHoursResult,
  SessionLocationRequest,
  SessionLocationResult,
} from "./types";

/**
 * 자주 가는 장소 · 오늘 위치 · 영업시간. `NEXT_PUBLIC_API_BASE_URL`이 있으면 실제 백엔드, 없으면 목데이터.
 */

/** LOCATION-1. GET /api/v1/food-trucks/:foodTruckId/locations. 고정(is_favorite) 여부가 함께 온다 */
export function getSavedLocations(foodTruckId: number): Promise<SavedLocation[]> {
  if (!realApi) return mockLocations.getSavedLocations();
  return apiFetch<SavedLocation[]>(`/food-trucks/${foodTruckId}/locations`);
}

/**
 * LOCATION-5. PATCH /api/v1/food-trucks/:foodTruckId/locations/:locationId/favorite — 맨 위 고정 켜기·끄기.
 * 현재 값을 뒤집지 않고 **바꿀 값을 보낸다.** 연타·재시도로 두 번 가도 결과가 같다.
 */
export async function setLocationFavorite(
  foodTruckId: number,
  locationId: number,
  isFavorite: boolean,
): Promise<LocationFavoriteResult> {
  if (!realApi) return mockLocations.setLocationFavorite(locationId, isFavorite);
  const place = await apiFetch<SavedLocation>(
    `/food-trucks/${foodTruckId}/locations/${locationId}/favorite`,
    { method: "PATCH", body: { is_favorite: isFavorite } },
  );
  return { id: place.id, is_favorite: place.is_favorite };
}

/**
 * LOCATION-4. PUT /api/v1/sessions/:sessionId/location — 오늘 영업 위치.
 * `open_time` · `close_time`을 보내지 않으면 서버는 저장된 영업시간을 그대로 둔다.
 */
export function setSessionLocation(
  sessionId: number,
  body: SessionLocationRequest,
): Promise<SessionLocationResult> {
  if (!realApi) return mockSessions.setSessionLocation(sessionId, body);
  return apiFetch<SessionLocationResult>(`/sessions/${sessionId}/location`, { method: "PUT", body });
}

/**
 * 영업시간 저장. **영업시간만 바꾸는 API가 없다** — 위치 설정(LOCATION-4)에 함께 보내야 하고,
 * 그 요청은 위도 · 경도 · 위치 이름을 반드시 받는다.
 *
 * 홈이 가진 오늘 세션(STORE-SESSION-1)에는 좌표가 없어서, 공유 페이지 API(CUSTOMER-2)로 오늘 좌표를 받아 함께 보낸다.
 * 위치를 아직 정하지 않았으면 보낼 좌표가 없다 — `LOCATION_REQUIRED`를 던진다(화면이 "위치를 먼저 정해 주세요"를 보인다).
 *
 * 백엔드에 "오늘 세션 응답에 좌표를 넣거나, 영업시간만 저장할 수 있게 해 달라"고 요청할 것. 반영되면 이 우회를 지운다.
 * 지금은 이 요청이 location_id를 보내지 않아 자주 가는 장소와의 연결(location_id)이 풀린다. 화면에는 영향이 없다.
 *
 * @param shareSlug 내 트럭의 공유 슬러그(share_url 끝). 오늘 좌표를 받는 데 쓴다
 */
export async function setSessionHours(
  sessionId: number,
  hours: SessionHoursRequest,
  shareSlug: string,
): Promise<SessionHoursResult> {
  if (!realApi) return mockSessions.setSessionHours(sessionId, hours);

  const today = await apiFetch<{
    location_label: string | null;
    latitude: number | null;
    longitude: number | null;
  }>(`/customer/food-trucks/${encodeURIComponent(shareSlug)}`, { auth: false });

  if (today.latitude === null || today.longitude === null || !today.location_label) {
    throw new ApiError("LOCATION_REQUIRED", "영업시간은 위치를 정한 뒤에 저장할 수 있어요");
  }

  const result = await setSessionLocation(sessionId, {
    location_id: null,
    latitude: today.latitude,
    longitude: today.longitude,
    location_label: today.location_label,
    ...hours,
  });
  return {
    session_id: result.session_id,
    open_time: result.open_time ?? hours.open_time,
    close_time: result.close_time ?? hours.close_time,
  };
}

/** 위치를 정하지 않아 영업시간을 저장할 수 없었는가 */
export function isLocationRequiredError(error: unknown): boolean {
  return error instanceof ApiError && error.code === "LOCATION_REQUIRED";
}

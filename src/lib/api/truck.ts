import type { MockScenario } from "@/lib/mock/mockFetch";
import { getMockSharedTruck } from "@/lib/mock/sharedTrucks";
import { apiFetch, realApi } from "./client";
import { isTruckDetail, toSharedTruck } from "./customer";
import { ApiError } from "./error";
import { isCallableSlug, normalizeSlug } from "./slug";
import type { SharedTruck } from "./types";

/**
 * 6-2. GET /api/v1/customer/food-trucks/:shareSlug — **브라우저가** 트럭 한 대를 부른다. 없는 트럭이면 null.
 *
 * 쓰는 곳 두 군데(2026-12-16에 lib/api/nearby.ts에서 옮김)
 * - 주변 트럭 시트의 메뉴(TruckSheet)
 * - 정적 공유 페이지 `/t?slug=`(SharedTruckBySlug). 앱인토스는 서버 렌더링을 허용하지 않아서
 *   슬러그를 주소의 쿼리로 받아 브라우저에서 부른다. 웹의 `/t/:slug`는 서버에서 부른다(lib/api/customer.ts)
 *
 * 주소에서 받은 글자를 그대로 백엔드 주소에 넣으므로 `..` 같은 슬러그를 거른다(lib/api/slug.ts).
 * 응답 검사와 변환은 서버 쪽과 같다.
 *
 * `NEXT_PUBLIC_API_BASE_URL`이 없으면(로컬 개발) 목데이터다.
 *
 * @param scenario `?mock=` 값. 목데이터일 때만 듣는다
 * @throws ApiError 서버가 답하지 않거나 404가 아닌 오류를 줬거나, 알 수 없는 모양으로 답했을 때
 */
export async function getTruckBySlug(
  slug: string,
  scenario: MockScenario,
): Promise<SharedTruck | null> {
  const key = normalizeSlug(slug);
  if (!realApi) return getMockSharedTruck(key, scenario);
  if (!isCallableSlug(key)) return null;

  let body: unknown;
  try {
    body = await apiFetch<unknown>(`/customer/food-trucks/${encodeURIComponent(key)}`, {
      auth: false,
    });
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return null;
    throw error;
  }
  if (!isTruckDetail(body)) {
    throw new ApiError("INVALID_RESPONSE", "서버가 알 수 없는 모양으로 답했어요");
  }
  return toSharedTruck(body);
}

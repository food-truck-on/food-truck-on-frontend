/**
 * 주소에서 받은 공유 슬러그를 백엔드에 보내기 전에 거르고 다듬는다.
 *
 * 공유 페이지가 서버에서 그릴 때(`/t/:slug`, lib/api/customer.ts)와 브라우저에서 그릴 때
 * (`/t?slug=`, 주변 트럭 시트 — lib/api/truck.ts)가 같이 쓴다. 전에는 서버 쪽에만 있었다(2026-12-16에 뺌).
 */

/**
 * 백엔드 주소 중 슬러그가 아닌 것. `GET /customer/food-trucks/nearby`는 주변 목록 조회라
 * `nearby`를 슬러그로 보내면 "위도·경도가 없다"는 400이 온다. 부르지 않고 없는 트럭으로 본다.
 */
const RESERVED_SLUGS = new Set(["nearby"]);

/** 슬러그 최대 길이. 가게 이름 20자 + 무작위 6자를 넉넉히 넘는 값이다. 그보다 길면 부르지 않는다 */
const SLUG_MAX_LENGTH = 100;

/**
 * 백엔드에 보내도 되는 슬러그인가. 아니면 부르지 않고 없는 트럭으로 본다(2026-12-01).
 *
 * `.` · `..`는 `encodeURIComponent`를 그대로 통과한다. `..`가 들어오면 주소가
 * `…/food-trucks/..` → `…/customer/`로 접혀서 **다른 엔드포인트**를 부르게 된다.
 * 주소로 받은 글자가 부를 곳을 바꾸게 두지 않는다.
 */
export function isCallableSlug(slug: string): boolean {
  if (!slug || slug === "." || slug === "..") return false;
  if (slug.length > SLUG_MAX_LENGTH) return false;
  return !RESERVED_SLUGS.has(slug);
}

/**
 * 주소에서 받은 슬러그를 한 가지 모양으로 맞춘다.
 * 백엔드 슬러그에는 한글이 들어간다(`타코야끼-달인-3fa9c1`). 주소창을 거치면 `%ED%83%80…`로 올 수도,
 * 한글 그대로 올 수도 있어서 먼저 풀어 놓고, 백엔드에 보낼 때 한 번만 다시 감싼다.
 */
export function normalizeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug).trim();
  } catch {
    // 깨진 %가 섞인 주소. 그대로 두면 백엔드가 없는 트럭(404)으로 답한다
    return slug.trim();
  }
}

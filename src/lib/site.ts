import { normalizeSlug } from "@/lib/api/slug";
import { isToss } from "@/lib/platform";

/**
 * 서비스의 절대 주소. 카카오톡 미리보기(OG)는 이미지·링크 주소가 `https://`로 시작해야 한다.
 *
 * **주소를 코드에 박지 않는다.** 배포는 Cloudflare(food-truck.cc)와 Vercel 두 곳이다(2026-12-10). 옮겨도 이 값만 바꾼다.
 * 옮기면 환경 변수 `NEXT_PUBLIC_SITE_URL` 하나만 바꾼다.
 *
 * 순서
 *   1. NEXT_PUBLIC_SITE_URL                  직접 정한 주소. 배포 후 반드시 넣는다
 *   2. VERCEL_PROJECT_PRODUCTION_URL         Vercel이 자동으로 넣어 주는 값. Cloudflare에는 이런 값이 없으니 1을 반드시 넣는다
 *   3. http://localhost:3001                 로컬 개발
 */
function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3001";
}

export const siteUrl = new URL(resolveSiteUrl());

export const siteName = "오늘 어디서 팔아요";

/**
 * 백엔드 share_url에서 슬러그만 뗀다. 풀어 둔(디코딩한) 글자다 — 주소에 넣을 때 한 번만 감싼다.
 * "https://오늘어디서팔아요.kr/takoyaki-dalin" → "takoyaki-dalin"
 *
 * 백엔드는 전체 URL을 주는데, 도메인이 바뀌면 저장된 링크가 전부 죽는다.
 * 슬러그만 저장해 달라고 요청해 둔 상태다(status.md). 반영되면 share_url 대신 슬러그를 바로 쓴다.
 */
export function shareSlugFrom(shareUrl: string): string {
  return normalizeSlug(shareUrl.split("/").filter(Boolean).at(-1) ?? "");
}

/**
 * 웹의 공유 페이지 경로. 서버가 그려서 카카오톡 미리보기가 붙는다(app/t/[slug]/page.web.tsx).
 * "takoyaki-dalin" → "/t/takoyaki-dalin"
 */
export function webTruckPath(slug: string): string {
  return `/t/${encodeURIComponent(slug)}`;
}

/**
 * 이 빌드 안에서 트럭 한 대를 여는 경로. "내 가게 페이지 미리보기" 같은 앱 안 이동에 쓴다.
 *
 *   웹        /t/takoyaki-dalin        서버가 그린다
 *   앱인토스  /t?slug=takoyaki-dalin   정적 페이지 하나가 쿼리로 받아 브라우저에서 부른다(app/t/page.tsx)
 *
 * 앱인토스는 서버 렌더링을 허용하지 않고, 정적 빌드는 슬러그를 미리 알 수 없어 `/t/:slug`를 만들 수 없다(2026-12-16).
 */
export function truckPath(slug: string): string {
  return isToss ? `/t?${new URLSearchParams({ slug })}` : webTruckPath(slug);
}

/**
 * 손님에게 보낼 **웹** 링크. **브라우저에서만 부른다.**
 * "https://(지금 배포된 주소)/t/takoyaki-dalin"
 *
 * 백엔드가 준 share_url을 그대로 복사하면 그 안의 도메인(명세 예시 `오늘어디서팔아요.kr`)으로 가서 링크가 죽는다.
 * NEXT_PUBLIC_SITE_URL이 있으면 그 주소를, 없으면 지금 열려 있는 주소를 쓴다.
 * (VERCEL_PROJECT_PRODUCTION_URL은 서버에서만 보여서 여기서는 못 쓴다)
 *
 * 앱인토스 빌드의 공유 링크(`intoss://`)는 4단계에서 따로 만든다. 그 전까지는 이 웹 링크를 그대로 쓴다.
 */
export function shareLinkFrom(shareUrl: string): string {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
  return new URL(webTruckPath(shareSlugFrom(shareUrl)), origin).toString();
}

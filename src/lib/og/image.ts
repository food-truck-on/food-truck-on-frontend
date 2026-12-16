/**
 * 카카오톡 미리보기 이미지(/t/:slug/opengraph-image)의 크기와 `og:image` 태그 값.
 * 이미지를 그리는 라우트(app/t/[slug]/opengraph-image/route.web.tsx)와 태그를 붙이는 페이지
 * (app/t/[slug]/page.web.tsx)가 같은 값을 쓴다(2026-12-16).
 */

/** 카카오톡 · 페이스북 등이 권하는 1.91:1 */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 };

/** `<meta property="og:image" …>`에 넣을 값. 주소는 상대 경로다 — 루트 레이아웃의 metadataBase가 절대 주소로 바꾼다 */
export function truckOgImage(slug: string) {
  return {
    url: `/t/${encodeURIComponent(slug)}/opengraph-image`,
    ...OG_IMAGE_SIZE,
    alt: "트럭 이름, 오늘 위치, 영업 상태",
    type: "image/png",
  };
}

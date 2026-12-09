import type { NextConfig } from "next";

/*
 * 메타 태그를 <head> 안에 넣어 줘야 하는 크롤러 목록.
 *
 * Next.js는 보통 메타 태그를 HTML 뒤쪽에 나중에 끼워 넣는다(streaming metadata).
 * 브라우저는 상관없지만, 링크 미리보기 크롤러는 처음 받은 <head>만 읽는 경우가 많다.
 * 기본 목록에 **카카오톡 크롤러(kakaotalk-scrap)가 없어서** 공유 링크 미리보기가 안 뜰 수 있었다(2026-11-05 확인).
 *
 * 이 설정은 기본 목록을 **덮어쓴다.** 그래서 Next 16.3의 기본 목록
 * (node_modules/next/dist/shared/lib/router/utils/html-bots.js)을 그대로 옮기고 카카오를 덧붙였다.
 * Next를 올릴 때 기본 목록이 바뀌었는지 확인할 것.
 */
const NEXT_DEFAULT_BOTS =
  "[\\w-]+-Google|Google-[\\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight";

/*
 * 모든 응답에 붙이는 보안 헤더(2026-12-01). 전에는 하나도 없었다.
 *
 * - X-Content-Type-Options   브라우저가 파일 종류를 추측해서 스크립트로 실행하지 못하게 한다
 * - Referrer-Policy          다른 사이트로 나갈 때(카카오맵 길찾기 등) 주소의 경로를 넘기지 않는다.
 *                            공유 링크의 슬러그가 밖으로 새지 않는다
 * - Permissions-Policy       이 앱이 쓰는 기기 기능은 위치 하나다. 카메라·마이크는 끈다
 * - frame-ancestors / X-Frame-Options
 *                            남의 사이트가 이 앱을 iframe에 넣어 버튼을 대신 누르게 하지 못하게 한다(클릭재킹).
 *                            웹뷰는 iframe이 아니라서 영향이 없다. 미니앱 입점 때 iframe으로 띄워야 한다면 여기를 푼다
 *
 * HTTPS 강제(HSTS)는 Vercel이 붙여 준다.
 */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
];

const nextConfig: NextConfig = {
  htmlLimitedBots: new RegExp(`${NEXT_DEFAULT_BOTS}|kakaotalk-scrap`, "i"),
  headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;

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
/*
 * 스크립트 · 이미지 · 연결의 출처를 정해 두는 정책(CSP). **아직 막지 않고 보고만 한다(Report-Only, 2026-12-01).**
 *
 * 이 헤더는 아무것도 막지 않는다. 아래 목록에 없는 출처를 쓰면 브라우저 콘솔에
 * "[Report Only] Refused to …"가 찍힐 뿐이다. 그 줄을 모아 목록을 맞춘 뒤에 강제로 바꾼다.
 *
 * **카카오 · 브이월드 출처 목록은 확인이 덜 됐다.** 카카오 공유 SDK와 브이월드 지도가 실제로 어디서 무엇을 받는지는
 * 화면을 열어 콘솔을 봐야 안다. 지금 목록은 불러오는 주소(lib/kakao/share.ts · lib/map/vworld.ts)에서 출발한 것이다.
 *
 * 강제로 바꾸는 순서
 *   1. 배포 주소에서 /nearby · /owner/location(지도) · 영업 중 홈의 "카카오톡으로 공유하기"를 열고 콘솔을 본다
 *   2. "[Report Only]"로 찍힌 출처를 아래 목록에 더한다. 더 찍히지 않을 때까지 되풀이한다
 *   3. 아래 CSP_REPORT_ONLY의 key를 "Content-Security-Policy"로 바꾸고, SECURITY_HEADERS의 frame-ancestors 줄과 합친다
 *
 * 'unsafe-inline'을 둔 까닭 — Next.js가 화면을 붙이는 데 쓰는 스크립트와 아이콘의 style 속성이 인라인이다.
 * 이것까지 막으려면 요청마다 nonce를 만들어야 하고(proxy), 그러면 정적으로 만들어 둔 화면을 못 쓴다. 지금은 하지 않는다.
 * 개발 서버는 코드를 고치면 바로 바꿔 끼우느라 eval을 쓴다. 개발 서버에서만 허용한다.
 */
// 카카오톡 공유 SDK
const KAKAO_SCRIPTS = "https://t1.kakaocdn.net";
// 브이월드 — 지도 타일(이미지)과 좌표→주소(JSONP라 스크립트로 불린다)
const VWORLD = "https://api.vworld.kr";
// Cloudflare Web Analytics — Cloudflare가 배포 주소에 비콘 스크립트를 끼워 넣는다(2026-12-10 콘솔에서 확인)
const CLOUDFLARE_ANALYTICS_SCRIPT = "https://static.cloudflareinsights.com";
const CLOUDFLARE_ANALYTICS_CONNECT = "https://cloudflareinsights.com";
const CSP_REPORT_ONLY = {
  key: "Content-Security-Policy-Report-Only",
  value: [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${
      process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""
    } ${KAKAO_SCRIPTS} ${VWORLD} ${CLOUDFLARE_ANALYTICS_SCRIPT}`,
    "style-src 'self' 'unsafe-inline'",
    // 지도 타일, 카카오 공유 그림
    `img-src 'self' data: blob: ${VWORLD} https://*.kakaocdn.net`,
    "font-src 'self' data:",
    `connect-src 'self' https://*.kakao.com ${CLOUDFLARE_ANALYTICS_CONNECT}`,
    "frame-src 'self' https://*.kakao.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; "),
};

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  CSP_REPORT_ONLY,
];

/*
 * 앱인토스 빌드인가(`npm run build:toss`, NEXT_PUBLIC_PLATFORM=toss). src/lib/platform/index.ts의 isToss와 같은 조건이다.
 * 이 파일은 src 밖이라 그 모듈을 불러오지 않고 같은 식을 쓴다.
 */
const isToss = process.env.NEXT_PUBLIC_PLATFORM === "toss";

/*
 * 앱인토스 빌드만 정적 파일로 내보낸다(2026-12-16). 앱인토스는 서버 렌더링을 허용하지 않는다(CSR · SSG만).
 * 결과는 `out/`이고 `ait build`가 그 폴더를 묶는다(apps-in-toss.config.ts의 webBundleDir).
 *
 * - images.unoptimized   이미지 최적화 서버(/_next/image)가 없다. 원본 그대로 내보낸다
 * - trailingSlash        `/t?slug=` → `t/index.html`. 어느 정적 서버든 폴더의 index.html은 찾아 준다.
 *                        토스 웹뷰가 `intoss://…/t?slug=`를 어떤 주소로 여는지 실기기에서 확인하고 다시 정한다(계획 0단계)
 * - headers()는 내보내지 않는다. 정적 파일에는 Next가 헤더를 붙일 수 없다(Next 문서 "Static Exports — Unsupported Features")
 * - distDir를 두지 않는다. 정적 내보내기에서는 이 값이 `out/` 대신 결과 폴더가 된다
 */
const TOSS_EXPORT: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

/*
 * 웹에서만 쓰는 라우트 파일은 이름 끝을 `.web.tsx`로, 앱인토스에서만 쓰는 것은 `.toss.tsx`로 둔다(2026-12-16).
 * 빌드마다 다른 쪽 이름은 라우트로 보지 않는다. 예: `app/t/[slug]/page.web.tsx`는 웹에서만 `/t/:slug`가 된다.
 * 서버가 그려야 하는 화면(공유 페이지와 카카오톡 미리보기, 로그인 콜백)이 웹에만 있는 이유다.
 * 그냥 `.tsx`는 양쪽 빌드에 다 있다.
 */
const PAGE_EXTENSIONS = isToss ? ["toss.tsx", "toss.ts", "tsx", "ts"] : ["web.tsx", "web.ts", "tsx", "ts"];

const nextConfig: NextConfig = {
  ...(isToss
    ? TOSS_EXPORT
    : {
        /*
         * E2E 테스트(Playwright)는 목데이터로 따로 빌드한다. 평소 빌드(.next)와 섞이면 개발 서버와 부딪히고,
         * 백엔드 주소가 박힌 빌드를 E2E가 다시 쓰게 된다. 그래서 E2E만 `.next-e2e`에 빌드한다(playwright.config.ts).
         * 배포(Cloudflare · Vercel)에서는 이 변수가 없어 그대로 `.next`다.
         */
        distDir: process.env.NEXT_DIST_DIR || ".next",
        headers() {
          return [{ source: "/:path*", headers: SECURITY_HEADERS }];
        },
      }),
  pageExtensions: PAGE_EXTENSIONS,
  /*
   * 브라우저 번들에 넣을 값 중 이름이 NEXT_PUBLIC_으로 시작하지 않는 것. 빌드할 때 코드에 박힌다.
   * 카카오 REST API 키와 구글 OAuth 클라이언트 ID는 로그인 주소(client_id)에 그대로 보이는 공개 값이라 넣어도 된다.
   * **비밀값(KAKAO_CLIENT_SECRET 등)은 여기에 절대 넣지 않는다** — 넣는 순간 누구나 볼 수 있다.
   *
   * NEXT_PUBLIC_PLATFORM은 이름이 NEXT_PUBLIC_이지만 여기에도 둔다(2026-12-18). 웹 빌드에는 이 값이 아예 없는데,
   * 없는 NEXT_PUBLIC_ 값은 Next가 코드에 박지 않고 `process.env` 조회로 남긴다. 그러면 빌드가
   * `=== "toss"`를 상수로 접지 못해 토스 SDK 청크(lib/platform loadToss)가 웹 빌드에도 생긴다. 빈 문자열로라도 박아 둔다.
   */
  env: {
    KAKAO_REST_API_KEY: process.env.KAKAO_REST_API_KEY ?? "",
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? "",
    NEXT_PUBLIC_PLATFORM: process.env.NEXT_PUBLIC_PLATFORM ?? "",
  },
  htmlLimitedBots: new RegExp(`${NEXT_DEFAULT_BOTS}|kakaotalk-scrap`, "i"),
};

export default nextConfig;

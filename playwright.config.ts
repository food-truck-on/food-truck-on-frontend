import { defineConfig, devices } from "@playwright/test";

/*
 * E2E 테스트 설정(2026-12-12). `npm run e2e`로 돌린다. 자세한 것은 docs/testing.md.
 *
 * - **목데이터로 빌드한 프로덕션 서버**에 붙는다. Next.js 문서가 권하는 대로 개발 서버가 아니라 빌드본을 친다.
 *   백엔드 주소를 비워 두므로 실제 백엔드·실제 계정을 건드리지 않고, 매번 같은 데이터로 시작한다
 * - 빌드는 `.next-e2e`에 따로 한다(next.config.ts distDir). 평소 `.next`와 개발 서버를 건드리지 않는다
 * - 화면 폭은 360px — CLAUDE.md 완료 기준의 가장 좁은 폭이다. 이 앱은 웹뷰로 도는 모바일 화면이다
 */

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // CI는 지금 없다(docs/testing.md). 나중에 다시 켤 때를 위해 CI 환경 변수에 맞춘 값을 남겨 둔다
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  timeout: 30_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: BASE_URL,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "mobile-360",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 360, height: 740 },
        hasTouch: true,
      },
    },
  ],

  webServer: {
    // og 토큰을 만들고(빌드 전 단계와 같다) 목데이터로 빌드한 뒤 띄운다. 첫 실행은 1~2분 걸린다
    command: `node scripts/gen-og-tokens.mjs && npx next build && npx next start -p ${PORT}`,
    url: BASE_URL,
    timeout: 300_000,
    // 로컬에서는 이미 떠 있는 E2E 서버를 다시 쓴다. 코드를 고쳤으면 그 서버를 끄고 다시 돌린다
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
    stderr: "pipe",
    /*
     * .env.local보다 여기 값이 먼저다(Next.js는 이미 있는 환경 변수를 .env로 덮지 않는다).
     * 빈 글자로 두면 그 기능은 목데이터·미설정 상태로 돈다.
     */
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      NEXT_PUBLIC_API_BASE_URL: "",
      API_BASE_URL: "",
      NEXT_PUBLIC_SITE_URL: BASE_URL,
      NEXT_PUBLIC_MOCK_SCENARIOS: "on",
      // 외부 서비스는 부르지 않는다. 지도는 "불러오지 못했어요" 상태로 고정된다
      NEXT_PUBLIC_VWORLD_KEY: "",
      NEXT_PUBLIC_KAKAO_JS_KEY: "",
      KAKAO_REST_API_KEY: "",
      GOOGLE_CLIENT_ID: "",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});

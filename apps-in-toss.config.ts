import { defineConfig } from "@apps-in-toss/web-framework/config";

/**
 * 앱인토스(Apps in Toss) 미니앱 설정.
 * `ait build`가 프로젝트 루트에서 이 파일을 읽어 `webBundleDir`을 `.ait`로 묶는다.
 */
export default defineConfig({
  appName: process.env.NEXT_PUBLIC_TOSS_APP_NAME || "foodtruck-on",
  webBundleDir: "out",
  permissions: [
    { name: "geolocation", access: "access" },
    { name: "clipboard", access: "write" },
  ],
  navigationBar: {
    withBackButton: true,
    withHomeButton: true,
  },
  webView: {
    bounces: false,
    // /nearby에 자체 당겨서 새로고침(usePullToRefresh)이 있어 웹뷰 기본 새로고침을 끈다
    pullToRefreshEnabled: false,
  },
});

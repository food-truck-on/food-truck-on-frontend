import {
  Clipboard,
  getOperationalEnvironment,
  getPlatformOS,
  getSchemeUri,
  getTossAppVersion,
  Share,
} from "@apps-in-toss/web-framework";
import { shareOgImageUrl, tossDeepLink } from "@/lib/site";

/**
 * `@apps-in-toss/web-framework`(3.13.0)를 import하는 유일한 파일.
 *
 * 다른 파일은 `isToss`일 때만 `await loadToss()`(lib/platform/index.ts)로 불러와
 * 일반 웹 빌드 번들에 토스 SDK가 섞이지 않게 한다. 직접 `import("@/lib/platform/toss")`를 쓰면
 * 부르지 않는 청크로나마 웹 빌드에 SDK가 남는다(2026-12-18 확인).
 *
 * 일반 브라우저에서 SDK 상수 함수(`getOperationalEnvironment` 등)를 부르면
 * `window.__appsInTossConstants`가 없어 `TypeError`가 나고,
 * 비동기 브리지 함수(`appLogin` 등)를 부르면 `window.ReactNativeWebView`가 없어 `Error`가 난다.
 */

export type TossEnvironmentInfo = {
  inWebView: boolean;
  origin: string | null;
  environment: "toss" | "sandbox" | null;
  platformOS: "ios" | "android" | null;
  appVersion: string | null;
  schemeUri: string | null;
};

/** 현재 페이지가 앱인토스 ReactNativeWebView 안에서 돌고 있는가 */
export function isTossWebView(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as Window & { ReactNativeWebView?: unknown }).ReactNativeWebView)
  );
}

function safeCall<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}

/** 0단계 환경 점검용. 일반 브라우저에서도 예외를 던지지 않고 null로 돌려준다 */
export function readTossEnvironment(): TossEnvironmentInfo {
  return {
    inWebView: isTossWebView(),
    origin: typeof window !== "undefined" ? window.location.origin : null,
    environment: safeCall(getOperationalEnvironment),
    platformOS: safeCall(getPlatformOS),
    appVersion: safeCall(getTossAppVersion),
    schemeUri: safeCall(getSchemeUri),
  };
}

/*
 * 공유 (2026-12-18, 앱인토스 4단계). 앱인토스 빌드는 `intoss://` 링크만 공유한다(product-rules.md, 2026-12-15 확정).
 *
 * SDK 3.13.0에서 `getTossShareLink` · `share` · `setClipboardText`는 deprecated이고
 * `Share.createLink` · `Share.sendMessage` · `Clipboard.setText`가 그 자리를 잇는다. 안에서 부르는 네이티브 함수는 같다.
 *
 * 셋 다 async 함수로 감싼다. SDK의 `share`는 웹뷰가 아니면 **동기적으로** Error를 던지는데,
 * 감싸 두면 일반 브라우저에서도 거부된 Promise가 되어 화면이 "다시 시도" 상태로 받을 수 있다.
 */

/**
 * 트럭 한 대를 토스 앱에서 여는 공유 링크(`https://…`)를 만든다. 토스 서버를 거쳐서 시간이 걸릴 수 있다.
 * 미리보기 이미지는 웹 배포본의 카카오톡 미리보기 이미지를 쓴다(lib/site.ts shareOgImageUrl).
 */
export async function createTossShareLink(slug: string): Promise<string> {
  return await Share.createLink({ path: tossDeepLink(slug), ogImageUrl: shareOgImageUrl(slug) });
}

/** 기기의 공유 창을 띄워 메시지를 보낸다 */
export async function tossShare(message: string): Promise<void> {
  await Share.sendMessage({ message });
}

/**
 * 클립보드에 복사한다. 처음에는 토스가 클립보드 쓰기 권한을 묻고, 거절하면 `SetClipboardTextPermissionError`를 던진다.
 * 권한은 apps-in-toss.config.ts의 `permissions`에 `clipboard: write`로 선언해 두었다.
 */
export async function tossCopy(text: string): Promise<void> {
  await Clipboard.setText(text);
}

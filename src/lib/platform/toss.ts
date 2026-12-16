import {
  getOperationalEnvironment,
  getPlatformOS,
  getSchemeUri,
  getTossAppVersion,
} from "@apps-in-toss/web-framework";

/**
 * `@apps-in-toss/web-framework`(3.13.0)를 import하는 유일한 파일.
 *
 * 다른 파일은 `isToss`일 때만 `await import("@/lib/platform/toss")`로 불러와
 * 일반 웹 빌드 번들에 토스 SDK가 섞이지 않게 한다.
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

import {
  Device,
  getOperationalEnvironment,
  getPlatformOS,
  getSchemeUri,
  getTossAppVersion,
} from "@apps-in-toss/web-framework";
import { isTossWebView } from "@/lib/platform";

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

/**
 * 앱 밖 주소(카카오맵 길찾기 등)를 기기의 기본 브라우저나 해당 앱에서 연다(6단계, 2026-12-18).
 * 토스 웹뷰에서는 `target="_blank"`가 새 창을 띄운다는 보장이 없어 SDK로 넘긴다.
 *
 * SDK 3.13.0 타입: `Device.openURL: (url: string) => Promise<void>`.
 * 최상위 `openURL`도 같은 함수지만 deprecated라 `Device.openURL`을 쓴다.
 * 일반 브라우저에서는 SDK가 동기적으로 `Error`를 던진다. async 함수라 그것도 거부(reject)로 바뀐다 —
 * 부르는 쪽은 `catch` 하나로 실패를 받는다.
 */
export async function openExternalURL(url: string): Promise<void> {
  await Device.openURL(url);
}

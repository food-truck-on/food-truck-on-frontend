/**
 * 실행 플랫폼 구분.
 *
 * `NEXT_PUBLIC_PLATFORM=toss`로 빌드할 때만 토스 미니앱(정적 export)으로 동작한다.
 * 웹 빌드는 값이 비어 있어 `isToss === false`이고, `@apps-in-toss/web-framework`를 번들에 넣지 않는다.
 */
export const isToss = process.env.NEXT_PUBLIC_PLATFORM === "toss";

/**
 * 토스 콘솔에 등록한 미니앱 이름(`apps-in-toss.config.ts`의 `appName`과 같아야 한다).
 * `intoss://{appName}/…` 딥링크를 만들 때 쓴다.
 */
export const tossAppName = process.env.NEXT_PUBLIC_TOSS_APP_NAME || "foodtruck-on";

/**
 * 토스 SDK를 감싼 모듈(`./toss`)을 불러온다. 앱인토스 빌드에서만 부른다.
 *
 * 조건을 `isToss`가 아니라 환경 변수 식으로 **여기 바로** 쓴다. 빌드가 이 식을 상수로 접어서
 * 웹 빌드에서는 `import("./toss")`를 아예 빼고 SDK 청크도 만들지 않는다(2026-12-18 빌드 산출물로 확인).
 * 다른 파일에서 `isToss ? import(…) : …`로 쓰면 SDK가 부르지 않는 청크로나마 웹 빌드에 남는다.
 */
export function loadToss(): Promise<typeof import("./toss")> {
  return process.env.NEXT_PUBLIC_PLATFORM === "toss"
    ? import("./toss")
    : Promise.reject(new Error("앱인토스 빌드에서만 토스 SDK를 불러올 수 있어요"));
}

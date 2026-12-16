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

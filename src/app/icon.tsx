import { renderAppIcon } from "@/lib/og/appIcon";

/*
 * 빌드할 때 한 번 만든다. 앱인토스 빌드(output: "export")는 이 표시가 없으면 빌드가 멈춘다(2026-12-16).
 * 요청마다 달라지는 값을 쓰지 않아서 웹에서도 원래 정적이었다 — 동작은 같다.
 */
export const dynamic = "force-static";

/*
 * 탭 아이콘(파비콘). 그림은 lib/og/appIcon.tsx에 있다.
 * 64px로 만들어 두면 브라우저가 16 · 32px로 줄여 쓴다. 고해상도 화면에서도 선명하다.
 */
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return renderAppIcon(size.width, true);
}

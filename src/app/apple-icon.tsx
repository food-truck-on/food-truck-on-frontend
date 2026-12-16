import { renderAppIcon } from "@/lib/og/appIcon";

/*
 * 빌드할 때 한 번 만든다. 앱인토스 빌드(output: "export")는 이 표시가 없으면 빌드가 멈춘다(2026-12-16).
 * 요청마다 달라지는 값을 쓰지 않아서 웹에서도 원래 정적이었다 — 동작은 같다.
 */
export const dynamic = "force-static";

/*
 * 아이폰 "홈 화면에 추가" 아이콘. iOS가 모서리를 직접 둥글게 깎으므로 네모로 준다.
 * 둥글게 주면 깎인 모서리 밖으로 흰 귀퉁이가 남는다.
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return renderAppIcon(size.width, false);
}

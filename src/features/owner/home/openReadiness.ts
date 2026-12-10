import type { TodaySession } from "@/lib/api/types";

/*
 * 오픈할 수 있는가, 무엇이 남았는가. 사장님 홈의 버튼과 그 위 안내 한 줄이 같은 판단을 쓴다.
 * 화면과 떼어 둔 순수 함수라 따로 확인할 수 있다(openReadiness.test.ts).
 */

/** 위치와 메뉴가 둘 다 있어야 오픈할 수 있다. 명세 5-2의 조건과 같다 */
export function canOpen(session: TodaySession): boolean {
  return Boolean(session.location_label) && session.menu_count > 0;
}

/**
 * 오픈하려면 무엇이 남았는지 한 줄로. 다 됐으면 null — 버튼이 켜진 것으로 충분하다.
 * 영업시간은 넣지 않는다. 오픈 조건인지 아직 정해지지 않았다(product-rules.md `[미정]`).
 */
export function openHint(session: TodaySession | null): string | null {
  const needLocation = !session?.location_label;
  const needMenu = !session || session.menu_count === 0;

  if (needLocation && needMenu) return "위치와 메뉴를 정하면 오픈할 수 있어요";
  if (needLocation) return "위치만 정하면 오픈할 수 있어요";
  if (needMenu) return "메뉴만 정하면 오픈할 수 있어요";
  return null;
}

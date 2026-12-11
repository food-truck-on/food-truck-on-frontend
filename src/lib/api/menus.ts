import * as mockMenus from "@/lib/mock/menus";
import { apiFetch, realApi } from "./client";
import type { ImportYesterdayResult, Menu, NewMenu, SoldOutResult } from "./types";

/**
 * 메뉴. `NEXT_PUBLIC_API_BASE_URL`이 있으면 실제 백엔드, 없으면 목데이터.
 *
 * 실제 백엔드에는 "오늘 팔 메뉴" 목록이 따로 없다. **트럭 메뉴 중 판매 중(is_active)인 것이 곧 오늘 메뉴**이고,
 * 오픈할 때 그 목록이 세션에 저장된다(STORE-SESSION-1). 목데이터는 하루치 목록 하나로 같은 모습을 흉내 낸다.
 */

/** MENU-1. GET /api/v1/food-trucks/:foodTruckId/menus — 사용 안 함 메뉴까지 등록 순으로 온다 */
export function getMenus(foodTruckId: number): Promise<Menu[]> {
  if (!realApi) return mockMenus.getMenus();
  return apiFetch<Menu[]>(`/food-trucks/${foodTruckId}/menus`);
}

/** MENU-2. POST /api/v1/food-trucks/:foodTruckId/menus — 새 메뉴는 품절 아님 · 판매 중 */
export function addMenu(foodTruckId: number, body: NewMenu): Promise<Menu> {
  if (!realApi) return mockMenus.addMenu(body);
  return apiFetch<Menu>(`/food-trucks/${foodTruckId}/menus`, { method: "POST", body });
}

/** MENU-5. POST /api/v1/sessions/:sessionId/menus/import-yesterday — 본문 없음. 다시 불러도 중복되지 않는다 */
export function importYesterdayMenus(sessionId: number): Promise<ImportYesterdayResult> {
  if (!realApi) return mockMenus.importYesterdayMenus(sessionId);
  return apiFetch<ImportYesterdayResult>(`/sessions/${sessionId}/menus/import-yesterday`, {
    method: "POST",
  });
}

/**
 * MENU-6. PUT /api/v1/food-trucks/:foodTruckId/menus/:menuId/sold-out — 품절 **반전**. 본문 없음.
 * 오늘(KST) 하루만 품절이고 다음 날 저절로 풀린다(product-rules.md "품절").
 * 반전이라 같은 메뉴를 연달아 보내면 도로 돌아온다 — 화면이 응답 전 같은 메뉴의 재요청을 막는다.
 */
export function toggleSoldOut(foodTruckId: number, menuId: number): Promise<SoldOutResult> {
  if (!realApi) return mockMenus.toggleSoldOut(menuId);
  return apiFetch<SoldOutResult>(`/food-trucks/${foodTruckId}/menus/${menuId}/sold-out`, {
    method: "PUT",
  });
}

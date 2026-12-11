import * as mockSessions from "@/lib/mock/sessions";
import * as mockTrucks from "@/lib/mock/trucks";
import { apiFetch, realApi } from "./client";
import { ApiError } from "./error";
import type {
  CloseResult,
  CreateFoodTruckResult,
  MyFoodTruck,
  OpenResult,
  TodaySession,
} from "./types";

/**
 * 사장님의 트럭과 오늘 영업 세션. `NEXT_PUBLIC_API_BASE_URL`이 있으면 실제 백엔드, 없으면 목데이터(lib/mock).
 * 화면은 이 파일만 부른다.
 */

/**
 * FOOD-TRUCK-1. GET /api/v1/food-trucks/me — **트럭이 없으면 null.**
 * 백엔드는 404를 준다. 화면은 null을 보고 가게 이름 등록(/owner/setup)으로 보낸다.
 */
export async function getMyFoodTruck(): Promise<MyFoodTruck | null> {
  if (!realApi) return mockTrucks.getMyFoodTruck();
  try {
    return await apiFetch<MyFoodTruck>("/food-trucks/me");
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return null;
    throw error;
  }
}

/**
 * FOOD-TRUCK-2. POST /api/v1/food-trucks — 가게 이름 등록. 사장님 1명당 1대.
 * 이미 있으면 409 — `isTruckExistsError()`로 가린다.
 */
export function createFoodTruck(name: string): Promise<CreateFoodTruckResult> {
  if (!realApi) return mockTrucks.createFoodTruck(name);
  return apiFetch<CreateFoodTruckResult>("/food-trucks", { method: "POST", body: { name } });
}

/** 등록하려는데 이미 트럭이 있었는가(409 CONFLICT). 화면은 이걸 오류로 보이지 않고 홈으로 보낸다 */
export function isTruckExistsError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "CONFLICT" || mockTrucks.isTruckExistsError(error))
  );
}

/**
 * STORE-SESSION-1. GET /api/v1/food-trucks/:foodTruckId/sessions/today — **오늘 세션이 없으면 백엔드가 만들어서 준다.**
 * 그래서 실제 백엔드에서는 null이 오지 않는다. 목데이터만 `?session=none`일 때 null을 준다.
 *
 * - `menus`: 오픈 전에는 판매 중 메뉴 전체, 오픈 뒤에는 오픈 때 저장한 메뉴. 요약 문구("… 외 N개")는 화면이 만든다
 * - `location_label` · `open_time` · `close_time`: 정하지 않았으면 null
 */
export function getTodaySession(foodTruckId: number): Promise<TodaySession | null> {
  if (!realApi) return mockSessions.getTodaySession();
  return apiFetch<TodaySession>(`/food-trucks/${foodTruckId}/sessions/today`);
}

/**
 * STORE-SESSION-2. POST /api/v1/sessions/:sessionId/open
 * 위치와 판매 중 메뉴가 있어야 한다. 아니면 409 — 메시지가 까닭을 말한다(`openFailureMessage`).
 */
export function openSession(sessionId: number): Promise<OpenResult> {
  if (!realApi) return mockSessions.openSession(sessionId);
  return apiFetch<OpenResult>(`/sessions/${sessionId}/open`, { method: "POST" });
}

/** STORE-SESSION-3. POST /api/v1/sessions/:sessionId/close. 영업 중인 세션만 마감할 수 있다(아니면 409) */
export function closeSession(sessionId: number): Promise<CloseResult> {
  if (!realApi) return mockSessions.closeSession(sessionId);
  return apiFetch<CloseResult>(`/sessions/${sessionId}/close`, { method: "POST" });
}

/**
 * 서버가 거절한 까닭(409)이면 그 메시지를, 연결 문제면 연결을 확인하라는 말을 돌려준다.
 * 409 메시지는 명세에 적힌 사장님용 문장이다(예: "영업 위치를 먼저 설정해 주세요.").
 */
export function sessionActionMessage(error: unknown, action: "오픈" | "마감"): string {
  if (error instanceof ApiError && error.code === "CONFLICT" && error.message) return error.message;
  return action === "오픈"
    ? "오픈하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요"
    : "마감하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요";
}

/**
 * 홈의 "메뉴" 줄에 보일 요약. "타코야끼 8알 외 2개".
 * 명세는 메뉴 목록을 그대로 준다(전에는 요약 문구가 온다고 적혀 있었다). 메뉴가 없으면 undefined.
 */
export function menuSummary(session: Pick<TodaySession, "menus"> | null | undefined): string | undefined {
  const [first] = session?.menus ?? [];
  if (!first || !session) return undefined;
  const rest = session.menus.length - 1;
  return rest > 0 ? `${first.name} 외 ${rest}개` : first.name;
}

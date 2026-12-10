import { queryOptions, type QueryClient } from "@tanstack/react-query";
import type { TodaySession } from "@/lib/api/types";
import { getTodaySession } from "@/lib/mock/sessions";
import { getMyFoodTruck } from "@/lib/mock/trucks";
import { queryKeys } from "./keys";

/*
 * 사장님 화면 여러 곳이 같이 쓰는 쿼리. **키와 불러오는 함수를 한 쌍으로 묶어 둔다(2026-12-01).**
 *
 * 전에는 화면마다 `useQuery({ queryKey: queryKeys.todaySession, queryFn: getTodaySession })`를 따로 적었다
 * (오늘 세션 3곳, 내 푸드트럭 2곳). 한 곳만 다른 함수를 붙이면 같은 키에 다른 데이터가 들어간다.
 *
 * 쓰는 법
 *   const sessionQuery = useQuery(todaySessionQuery);
 *
 * 연동하는 날에는 lib/mock의 함수 안쪽만 바뀐다. 여기는 그대로다(frontend.md "데이터 불러오기").
 */

/** 5-1. 오늘 세션. 홈 · 위치 정하기 · 메뉴 정하기가 같은 캐시를 본다. 없으면 null */
export const todaySessionQuery = queryOptions({
  queryKey: queryKeys.todaySession,
  queryFn: getTodaySession,
});

/** 2-1. 내 푸드트럭. 홈 · 가게 이름 등록이 같은 캐시를 본다. 트럭이 없으면 null */
export const myFoodTruckQuery = queryOptions({
  queryKey: queryKeys.myFoodTruck,
  queryFn: getMyFoodTruck,
});

/**
 * 저장한 결과를 오늘 세션 캐시에 바로 넣는다. 다시 불러오지 않는다.
 * 위치를 정하면 홈의 "위치" 줄이, 오픈하면 홈의 상태가 그 자리에서 바뀐다.
 *
 * 다시 불러오지 않는 까닭 — 시험용 주소(?session=preparing)는 불러올 때마다 견본을 새로 줘서,
 * 다시 불러오면 방금 한 오픈이 되돌아간다.
 *
 * 캐시에 세션이 없으면(아직 못 받았거나 오늘 세션이 없음) 아무것도 하지 않는다.
 */
export function patchTodaySession(client: QueryClient, next: Partial<TodaySession>): void {
  client.setQueryData(todaySessionQuery.queryKey, (prev) => (prev ? { ...prev, ...next } : prev));
}

import { queryOptions, type QueryClient } from "@tanstack/react-query";
import type { TodaySession } from "@/lib/api/types";
import { getMyFoodTruck, getTodaySession } from "@/lib/api/owner";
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
 * 불러오는 함수는 lib/api/owner.ts다. 실제 백엔드와 목데이터는 그 안에서 갈린다(frontend.md "데이터 불러오기").
 */

/** FOOD-TRUCK-1. 내 푸드트럭. 홈 · 가게 이름 등록 · 메뉴 · 위치가 같은 캐시를 본다. 트럭이 없으면 null */
export const myFoodTruckQuery = queryOptions({
  queryKey: queryKeys.myFoodTruck,
  queryFn: getMyFoodTruck,
});

/**
 * STORE-SESSION-1. 오늘 세션. 홈 · 위치 정하기 · 메뉴 정하기가 같은 캐시를 본다.
 * 주소에 트럭 id가 들어가서 내 트럭을 먼저 안다 — 캐시에 있으면 그대로 쓰고 없으면 받아 온다.
 * 트럭이 없으면 세션도 없다(null). 그 사장님은 홈이 등록 화면으로 보낸다
 */
export const todaySessionQuery = queryOptions({
  queryKey: queryKeys.todaySession,
  queryFn: async ({ client }) => {
    const truck = await client.ensureQueryData(myFoodTruckQuery);
    return truck ? getTodaySession(truck.id) : null;
  },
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

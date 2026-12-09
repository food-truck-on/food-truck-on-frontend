/**
 * 주소 끝에 붙이는 시험용 값. 목데이터의 상황을 바꿔 볼 때 쓴다.
 *
 *   ?mock=slow | error | empty | unreachable   응답이 느림 · 실패 · 빈 데이터 · 답 없음 (mockFetch.ts)
 *   ?session=none | preparing | open | closed  오늘 세션의 상태 (sessions.ts)
 *   ?truck=none | taken                        트럭이 없는 사장님 (trucks.ts)
 *   ?at=hongdae                                홍대입구역에 서 있는 것으로 (nearbyTrucks.ts)
 *
 * 전에는 파일 다섯 곳이 주소창을 각자 읽었다(2026-12-01에 모음).
 * 읽는 곳이 하나라야 "어디서 듣게 할지"를 한 군데서 정할 수 있다.
 */
export type MockParamName = "mock" | "session" | "truck" | "at";

/**
 * 주소 끝의 시험용 값을 읽는다. 없으면 null.
 * 서버에서 실행될 때는 주소창이 없어 null이다 — 서버 화면(`/t/:slug`)은 searchParams를 직접 받는다.
 */
export function mockParam(name: MockParamName): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(name);
}

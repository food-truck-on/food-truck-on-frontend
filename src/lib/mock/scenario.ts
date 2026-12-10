/**
 * 주소 끝에 붙이는 시험용 값. 목데이터의 상황을 바꿔 볼 때 쓴다.
 *
 *   ?mock=slow | error | empty | unreachable | unauthorized
 *                                              응답이 느림 · 실패 · 빈 데이터 · 답 없음 · 로그인 풀림 (mockFetch.ts)
 *   ?session=none | preparing | open | closed  오늘 세션의 상태 (sessions.ts)
 *   ?truck=none | taken                        트럭이 없는 사장님 (trucks.ts)
 *   ?at=hongdae                                홍대입구역에 서 있는 것으로 (nearbyTrucks.ts)
 *
 * 전에는 파일 다섯 곳이 주소창을 각자 읽었다(2026-12-01에 모음).
 * 읽는 곳이 하나라야 "어디서 듣게 할지"를 한 군데서 정할 수 있다.
 */
export type MockParamName = "mock" | "session" | "truck" | "at";

/**
 * 시험용 값을 듣는가.
 *
 *   개발 서버(`npm run dev`)   항상 듣는다
 *   배포본                     환경 변수 `NEXT_PUBLIC_MOCK_SCENARIOS=on`일 때만 듣는다
 *
 * 전에는 배포 주소에서도 늘 들었다(2026-12-01에 바꿈). 누구든 주소 끝에 `?mock=error`를 붙이면
 * 에러 화면이, `?truck=none`을 붙이면 가게가 없는 것처럼 보였다. 시험용 바로가기(/dev)를
 * 배포 주소에서 막은 것(app/dev/layout.tsx)과 같은 이유로 이것도 막는다.
 *
 * 배포 주소에서 화면 상태를 보여 줘야 하면(시연 등) 배포 환경 변수(Cloudflare는 Build variables)에 `NEXT_PUBLIC_MOCK_SCENARIOS=on`을
 * 넣고 다시 배포한다. 이 값은 빌드할 때 코드에 박히므로 넣은 뒤 반드시 다시 배포해야 한다.
 *
 * 연동이 끝나 목데이터를 걷어내는 날 이 파일도 함께 지운다.
 */
export const mockScenariosEnabled =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_MOCK_SCENARIOS === "on";

/**
 * 주소 끝의 시험용 값을 읽는다. 없거나 듣지 않는 환경이면 null.
 * 서버에서 실행될 때는 주소창이 없어 null이다 — 서버 화면(`/t/:slug`)은 searchParams를 직접 받는다.
 */
export function mockParam(name: MockParamName): string | null {
  if (!mockScenariosEnabled) return null;
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(name);
}

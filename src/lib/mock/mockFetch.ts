import { ApiError } from "@/lib/api/error";
import { mockParam, mockScenariosEnabled } from "./scenario";

/**
 * 가짜 서버 호출. 실제 API가 오기 전까지 화면은 이 함수를 거쳐 데이터를 받는다.
 *
 * 진짜 fetch처럼 (1) 시간이 걸리고 (2) 실패할 수 있다.
 * 그래야 로딩 · 에러 · 빈 상태 화면을 지금 만들어 볼 수 있다.
 *
 * 브라우저 주소 끝에 ?mock=… 을 붙이면 상황을 바꿔 볼 수 있다.
 * (개발 서버에서는 항상, 배포본에서는 NEXT_PUBLIC_MOCK_SCENARIOS=on일 때만 — scenario.ts)
 *   /owner/menu?mock=slow    3초 걸린다       → 스켈레톤 확인
 *   /owner/menu?mock=error   서버 오류가 난다 → 에러 화면 확인
 *   /owner/menu?mock=empty   빈 데이터가 온다 → 빈 상태 확인
 *   /t/takoyaki-dalin?mock=unreachable   서버가 답하지 않는다 → 공유 페이지의 "기다리는 중" 화면 확인
 *   /owner?mock=unauthorized             로그인이 풀렸다(401) → 세션을 지우고 로그인으로 보내는지 확인
 */

export type MockScenario =
  | "normal"
  | "slow"
  | "error"
  | "empty"
  | "unreachable"
  | "unauthorized";

/**
 * ?mock= 값을 시나리오로 바꾼다. 모르는 값이면 normal.
 * 서버 컴포넌트(`/t/:slug`)는 주소창이 없어서 searchParams를 받아 이 함수로 넘긴다.
 */
export function parseScenario(value: unknown): MockScenario {
  // 배포본에서는 환경 변수를 켰을 때만 듣는다(scenario.ts)
  if (!mockScenariosEnabled) return "normal";

  if (
    value === "slow" ||
    value === "error" ||
    value === "empty" ||
    value === "unreachable" ||
    value === "unauthorized"
  ) {
    return value;
  }
  return "normal";
}

/** 주소창의 ?mock= 값. 서버에서 실행될 때는 주소창이 없어 normal이다 — 서버 화면은 scenario를 직접 넘긴다 */
function currentScenario(): MockScenario {
  return parseScenario(mockParam("mock"));
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * @param data      평소에 돌려줄 목데이터
 * @param emptyData ?mock=empty 일 때 돌려줄 값. 생략하면 data를 그대로 준다
 * @param scenario  서버 컴포넌트에서 부를 때만 넘긴다. 생략하면 주소창의 ?mock=을 읽는다
 */
export async function mockFetch<T>(
  data: T,
  emptyData: T = data,
  scenario: MockScenario = currentScenario(),
): Promise<T> {

  // 진짜 네트워크도 0초가 아니다. 짧게라도 기다려야 로딩 처리를 빼먹은 게 드러난다
  await sleep(scenario === "slow" ? 3000 : 400);

  if (scenario === "error") {
    throw new ApiError("INTERNAL_SERVER_ERROR", "서버에 연결하지 못했어요");
  }

  // 서버가 아예 답하지 않은 경우(시간 초과·연결 실패). 실제 호출(lib/api/customer.ts)이 던지는 것과 같은 code다
  if (scenario === "unreachable") {
    throw new ApiError("NETWORK_ERROR", "서버에 연결하지 못했어요");
  }

  // 토큰이 만료됐거나 무효가 된 경우. 명세의 공통 에러 응답이 401에 UNAUTHORIZED를 쓴다
  if (scenario === "unauthorized") {
    throw new ApiError("UNAUTHORIZED", "로그인이 필요해요");
  }

  // 화면이 받은 값을 고쳐도 목데이터 원본은 안 바뀌게 복사본을 준다
  return structuredClone(scenario === "empty" ? emptyData : data);
}

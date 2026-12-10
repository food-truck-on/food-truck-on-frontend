/**
 * API가 실패했을 때 던지는 에러.
 * 명세서 "공통 에러 응답"의 { error: { code, message } } 모양을 따른다.
 *
 * 목데이터(lib/mock)와 실제 호출(lib/api/customer.ts)이 같은 에러를 던진다.
 * 그래서 화면은 어느 쪽이 답했는지 몰라도 `code`로 같은 판단을 한다
 * (예: `isUnreachableError` · `isTruckExistsError` · `isAlreadySignedOutError`).
 *
 * 전에는 이 클래스가 lib/mock/mockFetch.ts에 있었다(2026-12-01에 옮김). 연동하는 날 mock 폴더를
 * 걷어내려면 실제 API가 쓰는 것이 mock 폴더에 있으면 안 된다.
 */
export class ApiError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

/**
 * 로그인이 풀렸는가(401). 토큰이 만료됐거나 다른 기기 로그인으로 무효가 된 경우다.
 * 명세의 공통 에러 응답이 401에 `UNAUTHORIZED`를 쓴다.
 *
 * 사장님 화면 어디서든 이 오류가 나오면 브라우저의 세션을 지우고 로그인 화면으로 보낸다
 * (features/auth/SessionExpiryWatcher.tsx). 화면마다 따로 처리하지 않는다.
 */
export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && error.code === "UNAUTHORIZED";
}

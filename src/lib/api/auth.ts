import * as mock from "@/lib/mock/auth";
import { apiFetch, realApi } from "./client";
import { isUnauthorizedError } from "./error";
import type { SocialLoginResult, SocialProvider } from "./types";

/**
 * 로그인 · 로그아웃. `NEXT_PUBLIC_API_BASE_URL`이 있으면 실제 백엔드, 없으면 목데이터(lib/mock/auth.ts).
 * 토큰 재발급(AUTH-2)은 화면이 부르지 않는다. 요청이 401을 받으면 lib/api/client.ts가 알아서 한다.
 */

/**
 * AUTH-1. POST /api/v1/auth/social — 인증 페이지가 돌려준 인가 코드를 넘기고 자체 토큰을 받는다.
 * `provider_token`은 제공자 토큰이 아니라 **인가 코드(code)** 다. 한 번 쓰면 다시 쓸 수 없다.
 * 토큰 교환(client secret)은 백엔드 몫이다. 프론트에는 secret이 없다.
 */
export function socialLogin(provider: SocialProvider, code: string): Promise<SocialLoginResult> {
  if (!realApi) return mock.socialLogin(provider, code);
  return apiFetch<SocialLoginResult>("/auth/social", {
    method: "POST",
    auth: false,
    body: { provider, provider_token: code },
  });
}

/**
 * AUTH-3. POST /api/v1/auth/logout — 성공하면 204. 서버가 refresh_token을 무효로 만든다.
 * 브라우저 세션은 이 함수가 지우지 않는다. 서버가 답한 뒤 화면이 `clearSession()`을 부른다.
 */
export function logout(): Promise<void> {
  if (!realApi) return mock.logout();
  return apiFetch<void>("/auth/logout", { method: "POST" });
}

/**
 * 로그아웃하려는데 토큰이 이미 만료됐거나 무효였는가(401). 서버 쪽은 이미 로그아웃된 것과 같아서
 * 화면은 실패로 보이지 않고 그대로 나간다.
 */
export function isAlreadySignedOutError(error: unknown): boolean {
  return isUnauthorizedError(error);
}

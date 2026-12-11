import { mockFetch } from "./mockFetch";
import type { SocialLoginResult, SocialProvider } from "@/lib/api/types";

/**
 * 목 로그인의 닉네임. 실제로는 카카오·구글 프로필 이름이 온다(가게 이름이 아니다 — 화면이 뒤에 "님"을 붙인다).
 *
 * 지어낸 이름이라 **개발 서버(`npm run dev`)에서만** 쓴다. 배포 빌드에서는 비워 두어서
 * 누가 로그인해도 "김달인님"으로 불리지 않고 "사장님"으로 불린다(lib/auth/session.ts).
 */
const MOCK_NICKNAME = process.env.NODE_ENV === "development" ? "김달인" : "";

/**
 * AUTH-1의 목데이터. 어떤 값을 넣어도 같은 사장님으로 로그인된다.
 * 실제 백엔드가 없을 때만 쓴다 — 화면은 lib/api/auth.ts를 부른다.
 *
 * ?mock=error 로 실패 화면을 볼 수 있다(lib/mock/mockFetch.ts).
 */
export function socialLogin(
  provider: SocialProvider,
  providerToken: string,
): Promise<SocialLoginResult> {
  return mockFetch<SocialLoginResult>({
    access_token: `mock-access-${provider}-${providerToken}`,
    refresh_token: `mock-refresh-${provider}`,
    user: { id: 1, nickname: MOCK_NICKNAME },
    is_new_user: false,
  });
}

/**
 * AUTH-3의 목데이터. 실제 백엔드가 없을 때만 쓴다 — 화면은 lib/api/auth.ts를 부른다.
 *
 * ?mock=error 로 실패를 볼 수 있다(lib/mock/mockFetch.ts).
 */
export function logout(): Promise<void> {
  return mockFetch<void>(undefined);
}


import { realApi } from "@/lib/api/client";
import type { SocialProvider } from "@/lib/api/types";
import { siteUrl } from "@/lib/site";

/**
 * 소셜 로그인 인증 페이지 주소.
 *
 * 프론트가 하는 일은 세 가지뿐이다(frontend.md "소셜 로그인").
 *   1. 인증 페이지로 보낸다         ← 이 파일
 *   2. 돌아온 code를 백엔드에 넘긴다 ← /login/callback (lib/api/auth.ts)
 *   3. 결과 세션을 저장한다          ← lib/auth/session.ts
 *
 * **실제 백엔드(`NEXT_PUBLIC_API_BASE_URL`)가 없으면 목 로그인이다.** 카카오·구글로 가지 않고 곧장 /login/callback으로 돌아온다.
 *
 * 실제 로그인에서 지킬 것
 * - **redirect_uri는 하나다.** 백엔드는 카카오·구글 모두 같은 `OAUTH_REDIRECT_URI`로 code를 바꾼다. 인증 페이지에 보낸 값과
 *   한 글자라도 다르면 교환이 실패한다. 그래서 `{NEXT_PUBLIC_SITE_URL}/login/callback`을 쿼리 없이 그대로 보내고,
 *   어느 제공자였는지는 `state`에 실어 돌려받는다. 로컬 개발에서 로그인하면 배포 주소의 콜백으로 돌아간다
 * - `state`에는 무작위 값을 함께 넣어 sessionStorage에 두고, 돌아왔을 때 같은지 확인한다. 남이 만든 링크로
 *   그 사람 계정에 로그인되는 것(로그인 CSRF)을 막는다
 * - client_id는 공개 값이라 프론트에 둔다(인증 페이지 주소에 그대로 보인다). client secret은 프론트에 두지 않는다
 * - 구글은 앱 안 웹뷰에서 OAuth를 막는다(disallowed_useragent). 웹뷰에서는 외부 브라우저
 *   (Android Custom Tabs / iOS SFSafariViewController)나 네이티브 SDK로 띄운다 — 아직 하지 않았다
 */

export const PROVIDER_NAME: Record<SocialProvider, string> = {
  kakao: "카카오",
  google: "구글",
};

/**
 * 카카오는 REST API 키, 구글은 OAuth 클라이언트 ID. 빌드할 때 박히는 공개 값이다.
 * 카카오 키는 이름이 NEXT_PUBLIC_으로 시작하지 않아서 next.config.ts의 env가 번들에 넣어 준다.
 */
const CLIENT_ID: Record<SocialProvider, string> = {
  kakao: process.env.KAKAO_REST_API_KEY ?? "",
  google: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
};

const STATE_KEY = "food-truck-on:oauth-state";

/** 인증 페이지가 돌려보낼 주소. 백엔드 `OAUTH_REDIRECT_URI`와 같아야 한다 */
export function redirectUri(): string {
  return new URL("/login/callback", siteUrl).toString();
}

/**
 * 로그인 버튼이 보낼 주소.
 *
 * 목 로그인일 때 시험용 상황 바꾸기. 로그인 화면 주소 끝에 붙인다.
 *   /login?mock=cancel   인증 페이지에서 "취소"를 누르고 돌아온 경우
 *   /login?mock=error    돌아왔는데 서버가 실패한 경우
 *   /login?mock=slow     서버가 느린 경우 (로딩 화면 확인)
 */
export function authorizeUrl(provider: SocialProvider, mock: string | null): string {
  if (!realApi) return mockAuthorizeUrl(provider, mock);

  const clientId = CLIENT_ID[provider];
  if (!clientId) {
    // 빌드 변수를 빠뜨렸다. 인증 페이지에 가 봐야 실패하므로 바로 실패 화면으로 보낸다
    return `/login/callback?${new URLSearchParams({ provider, error: "not_configured" })}`;
  }

  const state = `${provider}.${randomToken()}`;
  try {
    sessionStorage.setItem(STATE_KEY, state);
  } catch {
    // 저장이 막혀 있으면 돌아와서 확인할 수 없어 실패 화면이 뜬다. 다른 브라우저로 시도하게 안내한다
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: "code",
    state,
  });
  if (provider === "google") {
    // 백엔드가 구글 사용자 정보(sub · name)를 읽는다. 이메일은 받지 않는다
    params.set("scope", "openid profile");
    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  }
  return `https://kauth.kakao.com/oauth/authorize?${params}`;
}

function mockAuthorizeUrl(provider: SocialProvider, mock: string | null): string {
  const params = new URLSearchParams({ provider });

  if (mock === "cancel") {
    // 카카오·구글 모두 사용자가 동의하지 않으면 error=access_denied를 붙여 돌려보낸다
    params.set("error", "access_denied");
  } else {
    params.set("code", `mock-${Date.now()}`);
    if (mock === "error" || mock === "slow") params.set("mock", mock);
  }

  return `/login/callback?${params}`;
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * 돌아온 `state`가 이 브라우저에서 보낸 것인지 확인하고, 맞으면 제공자를 돌려준다. 확인한 값은 지운다(한 번만 쓴다).
 * **브라우저에서만 부른다.**
 */
export function consumeState(state: string): SocialProvider | null {
  let saved: string | null = null;
  try {
    saved = sessionStorage.getItem(STATE_KEY);
    sessionStorage.removeItem(STATE_KEY);
  } catch {
    return null;
  }
  if (!saved || saved !== state) return null;
  return providerFromState(state);
}

/** `state`의 앞부분(`kakao.…`)에서 제공자를 읽는다. 진짜인지는 `consumeState`가 확인한다 */
export function providerFromState(state: string | null): SocialProvider | null {
  const provider = state?.split(".")[0];
  return isProvider(provider) ? provider : null;
}

export function isProvider(value: unknown): value is SocialProvider {
  return value === "kakao" || value === "google";
}

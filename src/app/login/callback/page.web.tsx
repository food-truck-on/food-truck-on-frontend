import type { Metadata } from "next";
import { CallbackScreen } from "@/features/auth/CallbackScreen";
import { isProvider, providerFromState } from "@/lib/auth/social";

export const metadata: Metadata = { title: "로그인하는 중" };

/**
 * 카카오·구글 인증을 마치고 돌아오는 자리. 인증 페이지가 주소 끝에 결과를 붙여 보낸다.
 *   ?code=…&state=kakao.…               성공 (실제 로그인 — 제공자는 state 앞부분)
 *   ?error=access_denied&state=kakao.…  사용자가 취소
 *   ?provider=kakao&code=mock-…         목 로그인
 *
 * 실제 연동 때는 카카오·구글 개발자 콘솔의 Redirect URI에 이 주소를 등록한다.
 */
export default async function LoginCallbackPage({
  searchParams,
}: {
  // 웹 빌드에만 있는 라우트라 PageProps<"/login/callback">를 쓰지 않는다(app/t/[slug]/page.web.tsx와 같은 이유)
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { provider, code, error, state } = await searchParams;
  const stateValue = typeof state === "string" ? state : null;

  return (
    <CallbackScreen
      // 목 로그인은 provider를 주소에 싣고, 실제 로그인은 state에 싣는다(lib/auth/social.ts)
      provider={isProvider(provider) ? provider : providerFromState(stateValue)}
      code={typeof code === "string" ? code : null}
      error={typeof error === "string" ? error : null}
      state={stateValue}
    />
  );
}

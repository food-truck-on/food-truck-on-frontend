import type { Metadata } from "next";
import { LoginScreen } from "@/features/auth/LoginScreen";

export const metadata: Metadata = { title: "사장님 로그인" };

/**
 * 사장님 로그인. 주소 끝 ?mock=cancel | error | slow 로 돌아온 뒤의 상황을 바꿔 볼 수 있다.
 * 배포본에서는 환경 변수를 켰을 때만 듣는다(lib/mock/scenario.ts).
 *
 * **정적 페이지다(2026-12-16).** 전에는 서버가 searchParams로 ?mock=을 읽어 넘겼는데, 그러면 요청마다 서버에서 그려진다.
 * 앱인토스는 서버 렌더링을 허용하지 않아서, ?mock=은 버튼을 누를 때 화면이 주소창에서 읽는다(LoginScreen).
 */
export default function LoginPage() {
  return <LoginScreen />;
}

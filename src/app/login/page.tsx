import type { Metadata } from "next";
import { LoginScreen } from "@/features/auth/LoginScreen";
import { mockScenariosEnabled } from "@/lib/mock/scenario";

export const metadata: Metadata = { title: "사장님 로그인" };

/**
 * 사장님 로그인. 주소 끝 ?mock=cancel | error | slow 로 돌아온 뒤의 상황을 바꿔 볼 수 있다.
 * 배포본에서는 환경 변수를 켰을 때만 듣는다(lib/mock/scenario.ts).
 */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { mock } = await searchParams;
  return (
    <LoginScreen mock={mockScenariosEnabled && typeof mock === "string" ? mock : null} />
  );
}

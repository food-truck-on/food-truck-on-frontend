import type { ReactNode } from "react";
import { QueryProvider } from "@/lib/query/QueryProvider";

/**
 * 로그인 콜백은 백엔드 로그인을 `useMutation`으로 보낸다(frontend.md "데이터 불러오기"). 그 캐시를 여기서 감싼다.
 * 로그인 시작 화면(/login)은 React Query를 쓰지 않아서 감싸지 않는다 — 까닭은 lib/query/QueryProvider.tsx에 있다.
 */
// 웹 빌드에만 있는 라우트라 LayoutProps<"/login/callback">를 쓰지 않는다(app/t/[slug]/page.web.tsx와 같은 이유)
export default function LoginCallbackLayout({ children }: { children: ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}

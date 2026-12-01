"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

/**
 * 앱 전체의 React Query 캐시. `app/layout.tsx`에서 한 번만 감싼다(frontend.md "데이터 불러오기").
 *
 * 캐시는 useState로 한 번만 만든다. 컴포넌트 밖에 두면 서버에서 그릴 때 여러 사용자가 한 캐시를 나눠 쓴다.
 *
 * 기본값
 * - staleTime 0: 화면에 들어올 때마다 뒤에서 새로 받는다. 그동안 **전에 받은 데이터를 바로 보인다** —
 *   전에는 탭을 옮길 때마다 스켈레톤부터 다시 그렸다
 * - retry 1: 한 번만 더 해 본다. 기본값(3번)이면 서버가 죽었을 때 에러 화면이 7초 넘게 늦게 뜬다
 * - 창으로 돌아올 때 다시 받는다(기본값). 사장님이 앱을 내렸다 올리면 최신 상태가 보인다
 *
 * 로그아웃은 페이지를 새로 불러와서 캐시도 함께 사라진다. 다음 사장님에게 남지 않는다(LogoutButton).
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 0, retry: 1 },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

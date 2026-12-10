"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { isUnauthorizedError } from "@/lib/api/error";

/**
 * React Query 캐시를 쓰는 구역을 감싼다(frontend.md "데이터 불러오기").
 *
 * **데이터를 불러오는 구역의 레이아웃에서만 감싼다(2026-12-01).** 사장님 화면(app/owner/layout.tsx)과
 * 주변 트럭(app/nearby/layout.tsx)이다. 전에는 루트 레이아웃에서 앱 전체를 감쌌다. 그러면 React Query를
 * 한 줄도 쓰지 않는 공유 페이지(/t/:slug) · 시작 화면 · 로그인까지 그 코드를 내려받는다(압축해서 약 11KB).
 * 공유 페이지는 손님이 모바일 데이터로 처음 여는 화면이라 가장 가벼워야 한다.
 *
 * **캐시는 브라우저에 하나뿐이다.** 감싸는 곳이 둘이어도 같은 캐시를 본다.
 * - 브라우저: 처음 한 번 만들어 계속 쓴다. 사장님 홈 → 미리보기(/t/:slug) → 뒤로가기처럼
 *   감싼 구역을 나갔다 들어와도 받아 둔 데이터가 남아 스켈레톤부터 다시 그리지 않는다
 * - 서버: 그릴 때마다 새로 만든다. 하나를 두고 쓰면 여러 사용자가 한 캐시를 나눠 쓴다
 *
 * 기본값
 * - staleTime 0: 화면에 들어올 때마다 뒤에서 새로 받는다. 그동안 **전에 받은 데이터를 바로 보인다** —
 *   전에는 탭을 옮길 때마다 스켈레톤부터 다시 그렸다
 * - retry 1: 한 번만 더 해 본다. 기본값(3번)이면 서버가 죽었을 때 에러 화면이 7초 넘게 늦게 뜬다
 * - 창으로 돌아올 때 다시 받는다(기본값). 사장님이 앱을 내렸다 올리면 최신 상태가 보인다
 *
 * 로그아웃은 페이지를 새로 불러와서 캐시도 함께 사라진다. 다음 사장님에게 남지 않는다(LogoutButton).
 */
function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 0,
        // 로그인이 풀린 것(401)은 다시 해 봐도 같다. 바로 실패로 돌려 로그인 화면으로 보낸다
        retry: (failureCount, error) => failureCount < 1 && !isUnauthorizedError(error),
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

function getQueryClient(): QueryClient {
  // 서버에서는 요청마다 새 캐시를 쓴다
  if (typeof window === "undefined") return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
}

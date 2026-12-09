"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useToast } from "@/components/Toast/Toast";
import { isUnauthorizedError } from "@/lib/api/error";
import { clearSession } from "@/lib/auth/session";

/**
 * 로그인이 풀린 것을 한 곳에서 받는다. 사장님 화면의 레이아웃이 둔다(app/owner/layout.tsx). 2026-12-01 추가.
 *
 * 사장님 화면의 어느 요청이든(불러오기 · 저장) 서버가 401을 주면 —
 *   1. 브라우저의 세션을 지운다
 *   2. 까닭을 토스트로 알린다. 토스트는 루트 레이아웃에 있어 로그인 화면으로 넘어가도 남는다
 *   3. 로그인 화면으로 보낸다 — 세션이 사라지면 사장님 화면의 레이아웃이 보낸다
 *
 * 전에는 이 처리가 없었다. 토큰이 만료되면 화면마다 "불러오지 못했어요 · 다시 불러오기"가 떴고,
 * 다시 눌러도 같은 화면이었다. 할 수 있는 일은 다시 로그인하는 것뿐인데 그 말이 없었다.
 *
 * 화면마다 처리하지 않고 React Query의 캐시를 지켜본다. 요청이 어느 화면에서 나갔든 결과는 캐시를 거친다.
 * 로그아웃 버튼은 여기를 거치지 않는다. 로그아웃하려는데 이미 풀려 있었으면 그대로 나가면 되기 때문이다(LogoutButton).
 *
 * 지금은 목데이터라 401이 나올 일이 없다. 확인: /owner?mock=unauthorized
 * 토큰을 어디에 둘지(localStorage → httpOnly 쿠키)는 백엔드 답을 기다리는 중이다(lib/auth/session.ts).
 *
 * 그리는 것은 없다.
 */
export function SessionExpiryWatcher() {
  const client = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    /** 요청 여러 개가 한꺼번에 401을 받아도 한 번만 알린다 */
    let handled = false;

    const onError = (error: unknown) => {
      if (handled || !isUnauthorizedError(error)) return;
      handled = true;
      clearSession();
      // 받아 둔 데이터도 버린다. 페이지를 새로 불러오지 않고 로그인 화면으로 가므로 캐시가 그대로 남는다.
      // 다른 계정으로 다시 들어오면 앞 계정의 가게가 잠깐 보이게 된다
      client.clear();
      toast("로그인이 풀렸어요. 다시 로그인해 주세요", "notice");
    };

    const stopQueries = client.getQueryCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") onError(event.action.error);
    });
    const stopMutations = client.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") onError(event.action.error);
    });

    return () => {
      stopQueries();
      stopMutations();
    };
  }, [client, toast]);

  return null;
}

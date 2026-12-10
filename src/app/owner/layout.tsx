"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { ConnectionNotice } from "@/components/ConnectionNotice/ConnectionNotice";
import { SessionExpiryWatcher } from "@/features/auth/SessionExpiryWatcher";
import { hasSession, subscribeSession } from "@/lib/auth/session";
import { QueryProvider } from "@/lib/query/QueryProvider";

/**
 * 사장님 화면(/owner/*)은 로그인이 필요하다(frontend.md 라우팅 표).
 * 로그인하지 않았으면 /login으로 보낸다.
 *
 * 로그인 상태는 브라우저에만 있어서 서버에서 그릴 때는 알 수 없다(null).
 * 확인이 끝나기 전에는 아무것도 그리지 않는다 — 남의 화면이 잠깐 비쳤다 사라지는 것보다 낫다.
 *
 * 사장님 화면은 전부 React Query로 데이터를 불러온다. 그 캐시를 여기서 감싼다(lib/query/QueryProvider.tsx).
 */
export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  const router = useRouter();
  const signedIn = useSyncExternalStore(subscribeSession, hasSession, () => null);

  useEffect(() => {
    if (signedIn === false) router.replace("/login");
  }, [signedIn, router]);

  /*
   * 잠든 백엔드를 미리 깨운다(app/api/wake/route.ts). 사장님이 공유를 누를 즈음에는 깨어 있어야
   * 카카오톡 미리보기에 트럭 이름이 담긴다. 화면에 쓸 데이터가 아니라 응답은 보지 않는다.
   * 사장님 화면에 처음 들어왔을 때 한 번 — 탭을 옮겨도 이 레이아웃은 그대로라 다시 부르지 않는다.
   */
  useEffect(() => {
    if (!signedIn) return;
    void fetch("/api/wake", { method: "POST", keepalive: true }).catch(() => {});
  }, [signedIn]);

  return signedIn ? (
    <QueryProvider>
      {/* 서버가 로그인이 풀렸다고 답하면(401) 세션을 지운다. 그러면 위의 effect가 로그인으로 보낸다 */}
      <SessionExpiryWatcher />
      {/* 연결이 끊겼거나 새로 받기에 실패했을 때 화면 위에 한 줄로 알린다 */}
      <ConnectionNotice />
      {children}
    </QueryProvider>
  ) : null;
}

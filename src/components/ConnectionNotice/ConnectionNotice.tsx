"use client";

import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useCallback, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon/Icon";
import { useOnline } from "@/lib/network/useOnline";
import styles from "./ConnectionNotice.module.css";

/**
 * 화면에 보이는 데이터 가운데 **새로 받기에 실패한 것**이 있는가.
 * 받아 둔 데이터는 있는데(화면에 보이는데) 마지막으로 다시 받다가 실패했고, 지금 다시 받는 중도 아닌 경우다.
 * 처음부터 못 받은 경우는 여기 해당하지 않는다 — 그건 화면이 에러 상태를 그린다(lib/query/screenState.ts).
 */
function useStaleData(client: QueryClient): boolean {
  const cache = client.getQueryCache();
  const subscribe = useCallback((onChange: () => void) => cache.subscribe(onChange), [cache]);

  return useSyncExternalStore(
    subscribe,
    () =>
      cache
        .getAll()
        .some(
          (query) =>
            query.getObserversCount() > 0 &&
            query.state.data !== undefined &&
            query.state.status === "error" &&
            query.state.fetchStatus === "idle",
        ),
    () => false,
  );
}

/**
 * 화면의 데이터가 최신이 아닐 수 있다는 안내. React Query로 데이터를 불러오는 구역의 레이아웃이
 * 화면 위에 둔다(app/owner/layout.tsx · app/nearby/layout.tsx). 2026-12-01 추가.
 *
 * 받아 둔 데이터가 있으면 뒤에서 다시 받다가 실패해도 화면은 그 데이터를 계속 보인다(screenState).
 * 빈 화면보다 낫지만, 전에는 **아무 표시가 없었다.** 야외에서 연결이 끊겨도 사장님은 화면이 최신인지 알 수 없었다.
 *
 *   연결이 끊김        "연결되면 저절로 새로 불러와요". 버튼을 두지 않는다 — 눌러도 할 수 있는 일이 없다.
 *                      연결이 돌아오면 React Query가 다시 부른다(refetchOnReconnect 기본값)
 *   연결은 됐는데 실패  "조금 전에 받은 정보"임을 알리고 "다시 불러오기"를 준다
 *
 * 연결이 끊긴 동안 누른 저장(오픈 · 품절 등)은 실패하지 않고 **기다렸다가** 연결되면 나간다(React Query 기본 동작).
 * 그동안 버튼은 처리 중으로 보인다. 이 안내가 그 까닭을 말해 준다.
 *
 * 알림 영역(role="status")은 처음부터 화면에 둔다. 내용이 생길 때 영역까지 새로 만들면 스크린리더가 놓친다(Toast와 같다).
 */
export function ConnectionNotice() {
  const online = useOnline();
  const client = useQueryClient();
  const stale = useStaleData(client);

  return (
    <div role="status">
      {!online ? (
        <div className={styles.notice}>
          <span className={styles.icon}>
            <Icon name="alert" size="sm" />
          </span>
          <p className={styles.text}>인터넷 연결이 끊겨 있어요. 연결되면 저절로 새로 불러와요</p>
        </div>
      ) : stale ? (
        <div className={styles.notice}>
          <span className={styles.icon}>
            <Icon name="alert" size="sm" />
          </span>
          <p className={styles.text}>
            최신 정보를 받아 오지 못했어요. 조금 전에 받은 정보를 보여 주고 있어요
          </p>
          <button
            type="button"
            className={styles.action}
            onClick={() => void client.refetchQueries({ type: "active" })}
          >
            다시 불러오기
          </button>
        </div>
      ) : null}
    </div>
  );
}

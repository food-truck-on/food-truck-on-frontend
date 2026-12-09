"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/Button/Button";
import { StateMessage } from "@/components/StateMessage/StateMessage";
import styles from "./SharedTruckScreen.module.css";

/** 저절로 다시 불러오는 횟수. 한 번에 최대 10초(lib/api/customer.ts) + 쉬는 2초라 여덟 번이면 1분 반쯤 기다린다 */
const MAX_AUTO_RETRIES = 8;
/** 다시 불러오기 사이에 쉬는 시간 */
const RETRY_GAP_MS = 2_000;

/**
 * 서버가 답하지 않을 때 공유 페이지(`/t/:slug`)가 보이는 화면. 2026-12-01 추가.
 *
 * 백엔드 서버는 한동안 요청이 없으면 잠들고, 깨어나는 데 34초(11/16) · 82초(11/17)가 걸렸다.
 * 전에는 10초 스켈레톤 뒤에 에러 화면이 떴고, "다시 불러오기"를 눌러도 또 10초 뒤에 같은 에러였다.
 * 카카오톡 링크를 누른 손님의 첫 화면이 에러였다. 손님이 잘못한 것도, 할 수 있는 것도 없는 상황이다.
 *
 * 그래서 에러로 보이지 않고 **기다리면 열린다**고 말한 뒤 저절로 다시 불러온다.
 * 처음 요청이 이미 서버를 깨우기 시작했으므로 몇 번 안에 열린다.
 * - 다시 불러온 결과가 트럭 정보면 이 화면이 그 화면으로 바뀐다
 * - 여전히 답이 없으면 이 화면이 그대로 남고(횟수도 남는다) 잠시 쉬었다 다시 부른다
 * - 여덟 번을 넘기면 멈추고 손님이 누르는 "다시 불러오기"만 남긴다. 그때는 진짜 장애일 수 있다
 *
 * 버튼 문구는 불러오는 중이든 아니든 같은 말이다(design-system.md "비활성 버튼 안에 안내 문구를 넣지 마라").
 *
 * 근본 해결은 서버를 재우지 않는 것이다(status.md). 이 화면은 그 전까지의 안전망이다.
 * 확인: /t/takoyaki-dalin?mock=unreachable
 */
export function WakingNotice() {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [tries, setTries] = useState(0);
  const gaveUp = tries >= MAX_AUTO_RETRIES && !refreshing;

  function refresh() {
    startRefresh(() => router.refresh());
  }

  useEffect(() => {
    if (refreshing || tries >= MAX_AUTO_RETRIES) return;

    const id = setTimeout(() => {
      setTries((count) => count + 1);
      startRefresh(() => router.refresh());
    }, RETRY_GAP_MS);
    return () => clearTimeout(id);
  }, [refreshing, tries, router]);

  return (
    <main className={styles.screen} aria-busy={!gaveUp}>
      <StateMessage
        fill
        titleAs="h1"
        role={gaveUp ? "alert" : "status"}
        title={gaveUp ? "트럭 정보를 불러오지 못했어요" : "트럭 정보를 불러오고 있어요"}
        description={
          gaveUp
            ? "서버가 계속 답하지 않아요. 인터넷 연결을 확인하고 잠시 뒤에 다시 불러와 주세요"
            : "평소보다 오래 걸리고 있어요. 1분쯤 걸릴 수 있어요. 이 화면을 그대로 두면 준비되는 대로 저절로 열려요"
        }
      >
        <Button
          variant="secondary"
          loading={!gaveUp}
          onClick={() => {
            // 손님이 직접 눌렀으면 처음부터 다시 센다
            setTries(0);
            refresh();
          }}
        >
          다시 불러오기
        </Button>
      </StateMessage>
    </main>
  );
}

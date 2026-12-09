"use client";

import { LoadError } from "@/components/StateMessage/LoadError";
import styles from "@/features/customer/share/SharedTruckScreen.module.css";

/**
 * 트럭 정보를 불러오지 못했을 때. 사과하지 않고 원인과 해결책을 말한다.
 * `retry()`는 서버에서 데이터를 다시 받아 와 그린다(Next 16.3부터 정식).
 *
 * 서버가 **아예 답하지 않은** 경우는 여기로 오지 않는다. 기다리는 화면이 저절로 다시 불러온다
 * (features/customer/share/WakingNotice.tsx). 여기는 서버가 오류로 답한 경우다.
 */
export default function SharedTruckError({ retry }: { retry: () => void }) {
  return (
    <main className={styles.screen}>
      <LoadError
        fill
        titleAs="h1"
        title="트럭 정보를 불러오지 못했어요"
        onRetry={() => retry()}
      />
    </main>
  );
}

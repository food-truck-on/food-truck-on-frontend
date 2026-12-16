import { StateMessage } from "@/components/StateMessage/StateMessage";
import styles from "./SharedTruckScreen.module.css";

/**
 * 없는 슬러그로 들어왔을 때. 링크를 잘못 복사했거나 중간이 잘린 경우가 대부분이다.
 * 손님이 할 수 있는 다음 행동은 사장님께 링크를 다시 받는 것뿐이라 그것을 안내한다.
 *
 * 웹 공유 페이지(app/t/[slug]/not-found.web.tsx)와 정적 공유 페이지(`/t?slug=`)가 같이 쓴다(2026-12-16).
 */
export function TruckNotFound() {
  return (
    <main className={styles.screen}>
      <StateMessage
        fill
        titleAs="h1"
        title="이 링크로는 트럭을 찾을 수 없어요"
        description="주소가 잘못 복사됐거나 일부가 잘렸을 수 있어요. 사장님께 링크를 다시 받아 열어 주세요"
      />
    </main>
  );
}

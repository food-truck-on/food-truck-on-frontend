import type { TodaySession } from "@/lib/api/types";
import { LogoutButton } from "./LogoutButton";
import styles from "./HomeScreen.module.css";

/**
 * 피그마 `18 홈 / 영업 종료`. 하루를 마무리하는 화면이라 이 한 장만 어둡게 그린다.
 *
 * **다크 모드가 아니다.** 시스템 설정과 무관하게 항상 어둡고, 다른 화면은 그대로 밝다.
 * 색은 `--bg-inverse` · `--text-on-inverse`(tokens.css)를 쓴다.
 */
export function ClosedNotice({ session }: { session: TodaySession }) {
  return (
    <section className={styles.closed}>
      {/* 마감한 뒤에 가장 자주 하는 일이 앱을 닫는 것이다. 여기서도 로그아웃할 수 있다 */}
      <div className={styles.closedTop}>
        <LogoutButton inverse />
      </div>
      <p className={styles.closedIcon} aria-hidden="true">
        🌙
      </p>
      <h1 className={styles.closedTitle}>오늘도 영업 수고하셨어요</h1>
      <p className={styles.closedDesc}>{session.location_label}에서 손님들을 만났어요</p>

      <dl className={styles.closedSummary}>
        <div className={styles.closedItem}>
          <dt className={styles.rowLabel}>오늘 판매 메뉴</dt>
          <dd className={styles.rowValue}>{session.menu_count}개</dd>
        </div>
        <div className={styles.closedItem}>
          <dt className={styles.rowLabel}>영업 위치</dt>
          <dd className={styles.rowValue}>{session.location_label}</dd>
        </div>
      </dl>

      {/* 마감 직후 "오늘 영업을 마감했어요" 토스트가 이 글자를 덮지 않게 하단 요소로 표시한다(globals.css) */}
      <p className={styles.closedOutro} data-bottom-cta>
        푹 쉬고 내일 또 힘내볼까요?
      </p>
    </section>
  );
}

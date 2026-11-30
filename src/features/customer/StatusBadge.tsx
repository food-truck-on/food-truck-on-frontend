import styles from "./StatusBadge.module.css";

/**
 * 손님 화면의 영업 상태 배지. 공유 페이지(`/t/:slug`)와 주변 트럭 화면(`/nearby`)이 같이 쓴다.
 *
 * 상태를 색으로만 표현하지 않는다. 점 + 글자를 함께 쓴다.
 * 손님의 첫 질문은 "지금 열었나"라서 글자를 본문 크기로 쓴다(2026-11-11, design-system.md "상태").
 * 영업 중은 꽉 찬 점, 준비 중은 속이 빈 점이라 흑백으로 봐도 모양이 다르다.
 */
export function StatusBadge({ status }: { status: "open" | "preparing" }) {
  const isOpen = status === "open";

  return (
    <span className={isOpen ? styles.badgeOpen : styles.badgePreparing}>
      <span className={isOpen ? styles.dotOpen : styles.dotPreparing} aria-hidden="true" />
      {isOpen ? "영업 중" : "준비 중"}
    </span>
  );
}

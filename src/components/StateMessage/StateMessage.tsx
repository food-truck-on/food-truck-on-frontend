import type { ReactNode } from "react";
import styles from "./StateMessage.module.css";

type Props = {
  /** 무슨 일이 있었는지 한 줄. 창 안의 좁은 자리(`inline`)에서는 생략하고 설명만 둔다 */
  title?: string;
  /**
   * 제목의 태그. 글자 모양은 같고 문서 구조만 다르다.
   * 화면에 이 안내 하나뿐이면 h1, 화면 제목 아래의 구역이면 h2, 목록 자리의 안내면 p(기본).
   */
  titleAs?: "h1" | "h2" | "p";
  /** 왜 그런지와 다음에 할 일. 사과하지 않고 원인과 해결책을 말한다(frontend.md "문구 작성") */
  description: string;
  /** 제목 위 그림(이모지). 장식이라 스크린리더에서 숨긴다 */
  icon?: string;
  /** 놓이는 자리. 둘레 여백만 다르다(StateMessage.module.css) */
  variant?: "page" | "section" | "card" | "inline";
  /** 남는 세로 공간을 다 차지하고 가운데에 선다. 화면에 이 안내 하나뿐일 때 */
  fill?: boolean;
  /** 실패는 alert, 기다리는 중·알림은 status. 처음부터 화면에 있는 빈 상태에는 주지 않는다 */
  role?: "alert" | "status";
  /** 다음 행동 버튼. 없으면 안내만 보인다 */
  children?: ReactNode;
};

/**
 * 에러 · 빈 상태 안내 한 덩어리 — 제목 · 설명 · (있으면) 다음 행동 버튼.
 * 데이터를 불러오는 화면의 네 상태 중 "에러"와 "빈 상태"가 이 모양이다(frontend.md "반드시 함께 구현할 것").
 *
 * 불러오기 실패는 문구까지 정해 둔 `LoadError`를 쓴다. 빈 상태 · 그 밖의 안내는 이걸 직접 쓴다.
 * 훅을 쓰지 않아서 서버 컴포넌트(`/t/:slug`의 없는 링크 화면)에서도 쓸 수 있다.
 */
export function StateMessage({
  title,
  titleAs: Title = "p",
  description,
  icon,
  variant = "page",
  fill = false,
  role,
  children,
}: Props) {
  return (
    <div
      role={role}
      className={[styles.message, styles[variant], fill ? styles.fill : ""]
        .filter(Boolean)
        .join(" ")}
    >
      {icon ? (
        <p className={styles.icon} aria-hidden="true">
          {icon}
        </p>
      ) : null}
      {title ? <Title className={styles.title}>{title}</Title> : null}
      <p className={styles.description}>{description}</p>
      {children}
    </div>
  );
}

import Link from "next/link";
import styles from "./HomeScreen.module.css";

type Props = {
  label: string;
  value?: string | null;
  /** 다른 화면으로 가는 줄 */
  href?: string;
  /** 이 화면에서 창을 여는 줄. href와 같이 쓰지 않는다 */
  onClick?: () => void;
  /**
   * 영업 중에는 채워진 줄을 주황으로 칠하지 않는다(피그마 `15`와 같다).
   * 주황 면은 "하나씩 채워 가는 중"을 보여 주는 표시인데, 오픈한 뒤에는 그 뜻이 끝났다.
   * 그대로 두면 초록 머리말 · 주황 줄 · 노랑 카카오 버튼이 한 화면에서 겨룬다.
   */
  plain?: boolean;
};

/** 사장님 홈의 위치·영업시간·메뉴 한 줄. 값이 있으면 채워진 모양, 없으면 회색 안내 */
export function SettingRow({ label, value, href, onClick, plain = false }: Props) {
  const filled = Boolean(value);
  const body = (
    <>
      <span className={styles.rowLabel}>{label}</span>
      <span className={filled ? styles.rowValue : styles.rowEmpty}>
        {/* 탭 이름이 "위치 정하기" · "메뉴 정하기"다. 같은 동작은 같은 단어로 — "설정"이 아니라 "정하기" */}
        {filled ? value : "아직 정하지 않았어요"}
      </span>
    </>
  );

  return (
    <li className={filled ? (plain ? styles.rowPlain : styles.rowFilled) : styles.row}>
      {/*
       * 갈 곳도 열 창도 없는 항목은 누를 수 있게 만들지 않는다.
       * 눌러도 아무 일이 없는 버튼을 두면 데모에서 반드시 눌린다.
       */}
      {href ? (
        <Link className={styles.rowLink} href={href}>
          {body}
          <span className={styles.rowChevron} aria-hidden="true">
            ›
          </span>
        </Link>
      ) : onClick ? (
        <button type="button" className={styles.rowLink} onClick={onClick}>
          {body}
          <span className={styles.rowChevron} aria-hidden="true">
            ›
          </span>
        </button>
      ) : (
        <div className={styles.rowStatic}>{body}</div>
      )}
    </li>
  );
}

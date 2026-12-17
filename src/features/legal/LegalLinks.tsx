import Link from "next/link";
import styles from "./legal.module.css";

/** 시작 화면 아래 — 이용약관 · 개인정보처리방침 · 위치기반서비스 이용약관 링크 */
export function LegalLinks() {
  return (
    <nav className={styles.links} aria-label="약관">
      <Link className={styles.link} href="/terms">
        이용약관
      </Link>
      <Link className={styles.link} href="/privacy">
        개인정보처리방침
      </Link>
      <Link className={styles.link} href="/location-terms">
        위치기반서비스 이용약관
      </Link>
    </nav>
  );
}

/**
 * 로그인 버튼 아래 안내. 약관은 "동의", 개인정보처리방침은 "확인"이라 쓴다 —
 * 서비스에 꼭 필요한 정보는 동의 없이 처리할 수 있고(개인정보 보호법 제15조), 방침은 알리는 문서라서다.
 * 사장님도 위치 정하기에서 "현재 위치"로 위치를 쓰므로 위치기반서비스 이용약관 동의를 여기서 받는다(2026-12-18).
 */
export function LoginConsent() {
  return (
    <p className={styles.consent}>
      시작하면{" "}
      <Link className={styles.link} href="/terms">
        이용약관
      </Link>
      과{" "}
      <Link className={styles.link} href="/location-terms">
        위치기반서비스 이용약관
      </Link>
      에 동의하고{" "}
      <Link className={styles.link} href="/privacy">
        개인정보처리방침
      </Link>
      을 확인한 것으로 봐요
    </p>
  );
}

/**
 * 손님 위치 안내 화면(/nearby)의 버튼 아래. 손님은 로그인하지 않으므로 위치를 쓰기 직전인 여기서 동의를 받는다(2026-12-18).
 * 위치정보법은 개인위치정보를 쓰기 전에 약관을 알리고 동의를 받으라고 한다.
 */
export function LocationConsent() {
  return (
    <p className={styles.consent}>
      {"'내 위치로 찾기'를 누르면 "}
      <Link className={styles.link} href="/location-terms">
        위치기반서비스 이용약관
      </Link>
      에 동의한 것으로 봐요
    </p>
  );
}

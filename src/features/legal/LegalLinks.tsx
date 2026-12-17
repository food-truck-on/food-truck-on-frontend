import Link from "next/link";
import styles from "./legal.module.css";

/** 시작 화면 아래 — 이용약관 · 개인정보처리방침 링크 */
export function LegalLinks() {
  return (
    <nav className={styles.links} aria-label="약관">
      <Link className={styles.link} href="/terms">
        이용약관
      </Link>
      <Link className={styles.link} href="/privacy">
        개인정보처리방침
      </Link>
    </nav>
  );
}

/**
 * 로그인 버튼 아래 안내. 약관은 "동의", 개인정보처리방침은 "확인"이라 쓴다 —
 * 서비스에 꼭 필요한 정보는 동의 없이 처리할 수 있고(개인정보 보호법 제15조), 방침은 알리는 문서라서다.
 */
export function LoginConsent() {
  return (
    <p className={styles.consent}>
      시작하면{" "}
      <Link className={styles.link} href="/terms">
        이용약관
      </Link>
      에 동의하고{" "}
      <Link className={styles.link} href="/privacy">
        개인정보처리방침
      </Link>
      을 확인한 것으로 봐요
    </p>
  );
}

"use client";

import Link from "next/link";
import { Button } from "@/components/Button/Button";
import styles from "@/features/auth/auth.module.css";

/**
 * 화면을 그리다가 예외가 났을 때. 이게 없으면 Next.js 기본 화면("Application error…")이 영어로 뜬다(2026-12-01 점검).
 * 없는 주소(not-found.tsx)와 같은 이유로 만들었고, 같은 틀(시작 화면)을 빌려 쓴다.
 *
 * 데이터를 못 불러온 경우는 여기로 오지 않는다. 그건 화면마다 에러 상태가 따로 있다(frontend.md "반드시 함께 구현할 것").
 * 여기는 코드가 예상하지 못한 값을 만나 화면 자체를 못 그린 경우다.
 * 공유 링크(/t/:slug)는 t/[slug]/error.tsx가 먼저 받는다.
 *
 * `retry()`는 이 화면 아래를 다시 받아 와 그린다. 그래도 같으면 처음 화면으로 나갈 수 있게 한다.
 */
export default function RootError({ retry }: { retry: () => void }) {
  return (
    <main className={styles.screen}>
      <section className={styles.hero} role="alert">
        <h1 className={styles.title}>화면을 불러오지 못했어요</h1>
        <p className={styles.desc}>
          화면을 그리다가 문제가 생겼어요. 다시 불러와도 같으면 처음 화면에서 다시 들어와 주세요
        </p>
      </section>

      <div className={styles.actions}>
        <Button block onClick={() => retry()}>
          다시 불러오기
        </Button>
        <Link className={styles.secondaryLink} href="/">
          처음 화면으로 가기
        </Link>
      </div>
    </main>
  );
}

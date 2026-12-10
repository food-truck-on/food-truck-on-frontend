"use client";

import { Button } from "@/components/Button/Button";
import styles from "@/features/auth/auth.module.css";
import "./globals.css";

/**
 * 루트 레이아웃(app/layout.tsx) 자체가 깨졌을 때. error.tsx는 레이아웃 **안쪽**만 받아서 이 경우를 못 잡는다.
 *
 * 이 화면은 루트 레이아웃을 **대신한다.** 그래서 <html> · <body>와 전역 스타일을 직접 갖는다.
 * - 서체: 주아체 변수(--font-jua)는 레이아웃이 붙이므로 여기에는 없다. tokens.css의 대체 서체로 보인다
 * - 토스트 · 쿼리 캐시도 없다. 버튼 두 개만 둔다
 * - "처음 화면으로"는 Link가 아니라 페이지를 새로 불러온다. 앱이 깨진 상태라 화면 전환에 기대지 않는다
 * - metadata를 내보낼 수 없어 <title>을 직접 쓴다
 */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="ko">
      <body>
        <title>화면을 불러오지 못했어요</title>
        <div className="app-shell">
          <main className={styles.screen}>
            <section className={styles.hero} role="alert">
              <h1 className={styles.title}>화면을 불러오지 못했어요</h1>
              <p className={styles.desc}>
                앱을 여는 중에 문제가 생겼어요. 다시 불러와도 같으면 처음 화면에서 다시 들어와 주세요
              </p>
            </section>

            <div className={styles.actions}>
              <Button block onClick={() => retry()}>
                다시 불러오기
              </Button>
              <Button block variant="secondary" onClick={() => window.location.replace("/")}>
                처음 화면으로 가기
              </Button>
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/Button/Button";
import { clearSession, hasSession, subscribeSession } from "@/lib/auth/session";
import styles from "../components/page.module.css";

/*
 * 개발 전용 바로가기. **개발 서버에서만 열린다** — 배포 주소에서는 app/dev/layout.tsx가 막는다(frontend.md 라우팅 표).
 * 11/4에 / 자리에 임시로 두었던 목록을 시작 화면이 생기면서 여기로 옮겼다.
 */
const groups = [
  {
    title: "온보딩",
    links: [
      ["/", "시작 화면"],
      ["/login", "사장님 로그인"],
      ["/login?mock=slow", "로그인 — 서버 느림(로딩)"],
      ["/login?mock=cancel", "로그인 — 취소하고 돌아옴"],
      ["/login?mock=error", "로그인 — 서버 실패"],
    ],
  },
  {
    title: "사장님 (로그인 필요)",
    links: [
      ["/owner", "사장님 홈"],
      ["/owner?truck=none", "가게 이름 등록 — 트럭 없는 사장님 (홈 → 등록 화면)"],
      ["/owner/setup?truck=taken", "가게 이름 등록 — 등록하면 '이미 등록됨'(409)"],
      ["/owner?mock=unauthorized", "로그인이 풀림(401) — 세션을 지우고 로그인 화면으로"],
      ["/owner/location", "위치 정하기"],
      ["/owner/menu", "메뉴 정하기"],
    ],
  },
  {
    title: "손님 — 주변 트럭",
    links: [
      ["/nearby", "주변 트럭 — 실제 위치(처음이면 권한 안내)"],
      ["/nearby?at=hongdae", "주변 트럭 — 홍대입구역에 있는 것으로 (거리·가까운 순)"],
      ["/nearby?at=hongdae&mock=slow", "주변 트럭 — 로딩 (3초)"],
      ["/nearby?at=hongdae&mock=error", "주변 트럭 — 에러"],
      ["/nearby?at=hongdae&mock=empty", "주변 트럭 — 주변 0대"],
    ],
  },
  {
    title: "손님 — 공유 링크",
    links: [
      ["/t/takoyaki-dalin", "영업 중"],
      ["/t/gilgeori-tteokbokki", "준비 중"],
      ["/t/wangmandu-halmeoni", "영업 종료"],
      ["/t/sotddukkeong-dakgangjeong", "오늘은 쉬어요"],
      ["/t/yeonnam-bungeoppang", "영업 중 — 품절 메뉴 있음 (주변 트럭에도 나옴)"],
      ["/t/dakkochi-hyeongje", "준비 중 — 긴 메뉴명 (주변 트럭에도 나옴)"],
      ["/t/takoyaki-dalin?mock=slow", "로딩 (3초)"],
      ["/t/takoyaki-dalin?mock=error", "에러"],
      ["/t/takoyaki-dalin?mock=unreachable", "서버가 답하지 않음 — 기다리는 화면(저절로 다시 불러옴)"],
      ["/t/no-such-truck", "없는 링크"],
      ["/t/takoyaki-dalin/opengraph-image", "카카오톡 미리보기 이미지"],
    ],
  },
  {
    title: "개발용",
    links: [["/dev/components", "공통 컴포넌트 모음"]],
  },
] as const;

function logout() {
  clearSession();
  window.location.reload();
}

export default function DevShortcutsPage() {
  const signedIn = useSyncExternalStore(subscribeSession, hasSession, () => null);

  return (
    <main className={styles.page}>
      <h1 className={styles.pageTitle}>개발용 바로가기</h1>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>로그인 상태: {signedIn === null ? "확인 중" : signedIn ? "로그인됨" : "로그아웃됨"}</h2>
        {/* 목데이터는 탭 메모리에 남아 있다. 이 페이지를 새로 불러와야 다음 로그인이 처음 상태에서 시작한다 */}
        <Button variant="secondary" disabled={!signedIn} onClick={logout}>
          로그아웃하기 (목 세션 지우기)
        </Button>
      </section>

      {groups.map(({ title, links }) => (
        <section key={title} className={styles.section}>
          <h2 className={styles.sectionTitle}>{title}</h2>
          <ul className={styles.group}>
            {links.map(([href, label]) => (
              <li key={href}>
                {/*
                 * Link가 아니라 <a>로 페이지를 새로 불러온다. 목데이터(탭 메모리)와 React Query 캐시가
                 * 비워져야 ?mock=error 같은 상황이 앞 화면에서 받아 둔 데이터에 가려지지 않는다
                 */}
                <a href={href}>
                  {label} — <code>{href}</code>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/Button/Button";
import styles from "@/features/auth/auth.module.css";
import { LegalLinks } from "@/features/legal/LegalLinks";

/**
 * 시작 화면 — 피그마 온보딩 `01 스플래시` + `02 역할 선택`을 한 장으로 합쳤다.
 *
 * 스플래시를 따로 두고 몇 초 기다리게 하지 않았다. 웹에서는 그 시간이 그냥 빈 화면이고,
 * 앱처럼 불러올 것도 없다. 로고를 위에 두어 스플래시 역할을 하고, 버튼을 바로 아래에 둔다.
 *
 * "손님으로 둘러보기"는 주변 트럭 화면(/nearby)으로 간다(2026-11-30, 전에는 비활성 + "준비하고 있어요").
 * 이 버튼을 누른 것이 "지도를 보려는 시점"이다. 위치 권한은 /nearby가 이유를 먼저 보인 뒤에 묻는다.
 * 손님의 또 다른 입구는 사장님이 보낸 공유 링크(/t/:slug)라 그것도 안내한다.
 */
export default function StartPage() {
  return (
    <main className={styles.screen}>
      <section className={styles.hero}>
        <Image className={styles.logo} src="/logo.png" alt="" width={104} height={104} priority />
        <h1 className={styles.title}>오늘 어디서 팔아요</h1>
        <p className={styles.desc}>
          사장님은 오늘 위치를 올리고, 손님은 링크 하나로 바로 찾아와요
        </p>
      </section>

      <div className={styles.actions}>
        {/* 다른 화면으로 가는 것이라 버튼 모양의 링크다(Button의 href) */}
        <Button block href="/login">
          사장님으로 시작하기
        </Button>
        <Button block variant="secondary" href="/nearby">
          손님으로 둘러보기
        </Button>
        <p className={styles.caption}>
          손님은 로그인 없이 볼 수 있어요. 사장님이 보낸 링크로도 바로 열려요
        </p>

        <LegalLinks />

        {/* 개발 서버에서만 보인다. /dev 화면도 같은 조건으로 배포 주소에서는 막혀 있다(app/dev/layout.tsx) */}
        {process.env.NODE_ENV === "development" ? (
          <Link className={styles.devLink} href="/dev/shortcuts">
            개발용 바로가기
          </Link>
        ) : null}
      </div>
    </main>
  );
}

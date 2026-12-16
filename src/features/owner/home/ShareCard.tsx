"use client";

import Link from "next/link";
import { Button } from "@/components/Button/Button";
import { useToast } from "@/components/Toast/Toast";
import { useShareLink } from "./useShareLink";
import styles from "./HomeScreen.module.css";

type Props = {
  /** 손님에게 보낼 전체 링크. 지금 배포된 주소로 만든 것이다(lib/site.ts shareLinkFrom) */
  link: string;
  /** 내 가게 공유 페이지의 경로. 웹 "/t/takoyaki-dalin", 앱인토스 "/t?slug=takoyaki-dalin" (lib/site.ts truckPath) */
  previewPath: string;
};

/**
 * 영업 중 홈의 공유 카드. 피그마 `15 홈 / 영업 중`의 "손님에게 공유할 링크".
 *
 * 영업 중인 사장님이 여기서 제일 자주 할 일은 링크를 카톡방에 보내는 것이다.
 * 그래서 카카오톡을 위에 두고, 복사는 보조로 둔다(오픈 완료 시트와 같은 순서).
 * 전에는 오픈 직후 시트에만 카카오톡이 있어서, 시트를 닫으면 "링크 복사하기"밖에 남지 않았다(2026-11-11).
 */
export function ShareCard({ link, previewPath }: Props) {
  const toast = useToast();
  const share = useShareLink(link, (message) => toast(message, "notice"));

  async function handleCopy() {
    if (await share.copy()) toast("링크를 복사했어요");
  }

  return (
    <section className={styles.share}>
      <div className={styles.shareHead}>
        <h2 className={styles.shareTitle}>손님에게 공유할 링크</h2>
        {/*
         * "손님 보기"는 탭이 아니다(2026-09-16 확정).
         * 다른 트럭까지 보이는 /nearby가 아니라 내 트럭의 공유 페이지만 연다.
         */}
        <Link className={styles.previewLink} href={previewPath}>
          내 가게 페이지 미리보기
        </Link>
      </div>
      {/* 백엔드 share_url이 아니라 지금 배포된 주소로 만든 링크를 보여 주고 복사한다(lib/site.ts) */}
      <p className={styles.shareUrl}>{link}</p>
      <div className={styles.shareActions}>
        <Button
          block
          variant="kakao"
          loading={share.sharing}
          onClick={() => void share.shareKakao()}
        >
          카카오톡으로 공유하기
        </Button>
        <Button block variant="secondary" onClick={() => void handleCopy()}>
          링크 복사하기
        </Button>
      </div>
    </section>
  );
}

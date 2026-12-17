"use client";

import Link from "next/link";
import { Button } from "@/components/Button/Button";
import skeleton from "@/components/Skeleton/skeleton.module.css";
import { useToast } from "@/components/Toast/Toast";
import { ShareLinkError } from "./ShareLinkError";
import { SHARE_BUTTON, useShareLink } from "./useShareLink";
import styles from "./HomeScreen.module.css";

type Props = {
  /** 내 트럭의 슬러그. 풀어 둔 글자다(lib/site.ts shareSlugFrom) */
  slug: string;
  /** 가게 이름. 앱인토스 공유 메시지에 들어간다 */
  truckName: string;
  /** 내 가게 공유 페이지의 경로. 웹 "/t/takoyaki-dalin", 앱인토스 "/t?slug=takoyaki-dalin" (lib/site.ts truckPath) */
  previewPath: string;
};

/**
 * 영업 중 홈의 공유 카드. 피그마 `15 홈 / 영업 중`의 "손님에게 공유할 링크".
 *
 * 영업 중인 사장님이 여기서 제일 자주 할 일은 링크를 손님에게 보내는 것이다.
 * 그래서 공유를 위에 두고, 복사는 보조로 둔다(오픈 완료 시트와 같은 순서).
 * 전에는 오픈 직후 시트에만 카카오톡이 있어서, 시트를 닫으면 "링크 복사하기"밖에 남지 않았다(2026-11-11).
 *
 * 웹은 카카오톡으로, 앱인토스는 기기 공유 창으로 보낸다(useShareLink). 앱인토스는 링크를 토스가 만들어 줘서
 * 만드는 동안 스켈레톤, 실패하면 "링크 다시 만들기"를 보인다.
 */
export function ShareCard({ slug, truckName, previewPath }: Props) {
  const toast = useToast();
  const share = useShareLink({ slug, truckName }, (message) => toast(message, "notice"));

  async function handleCopy() {
    if (await share.copy()) toast("링크를 복사했어요");
  }

  return (
    <section className={styles.share} aria-busy={share.status === "loading"}>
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
      {share.status === "error" ? (
        <ShareLinkError onRetry={share.retry} />
      ) : (
        <>
          {/* 백엔드 share_url이 아니라 이 빌드가 만든 링크를 보여 주고 복사한다(lib/site.ts) */}
          {share.link ? (
            <p className={styles.shareUrl}>{share.link}</p>
          ) : (
            <span className={`${styles.skeletonLineWide} ${skeleton.bone}`} aria-hidden="true" />
          )}
          <div className={styles.shareActions}>
            <Button
              block
              variant={SHARE_BUTTON.variant}
              loading={share.sharing}
              disabled={!share.link}
              onClick={() => void share.share()}
            >
              {SHARE_BUTTON.label}
            </Button>
            <Button
              block
              variant="secondary"
              disabled={!share.link}
              onClick={() => void handleCopy()}
            >
              링크 복사하기
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

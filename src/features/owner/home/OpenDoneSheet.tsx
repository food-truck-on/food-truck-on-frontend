"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BottomSheet } from "@/components/BottomSheet/BottomSheet";
import { Button } from "@/components/Button/Button";
import skeleton from "@/components/Skeleton/skeleton.module.css";
import { ShareLinkError } from "./ShareLinkError";
import { SHARE_BUTTON, useShareLink } from "./useShareLink";
import styles from "./OpenDoneSheet.module.css";

/** "복사했어요" 표시를 보여 주는 시간. 지나면 다시 복사 버튼으로 돌아온다 */
const COPIED_MS = 3000;

type Props = {
  open: boolean;
  /** 내 트럭의 슬러그. 풀어 둔 글자다(lib/site.ts shareSlugFrom) */
  slug: string;
  /** 가게 이름. 앱인토스 공유 메시지에 들어간다 */
  truckName: string;
  onClose: () => void;
};

/**
 * 오픈 직후 뜨는 시트. 피그마 `13 홈 / 오픈 완료 모달` · `14 홈 / 링크 복사됨`.
 * 근거 이미지: docs/assets/v3-2026.09.16.png (피그마를 쓸 수 없어 화면흐름도로 대조했다)
 *
 * 오픈하자마자 손님에게 링크를 보내는 게 다음 행동이라, 그 두 가지(복사 · 공유)만 둔다.
 * 웹은 카카오톡으로, 앱인토스는 기기 공유 창으로 보낸다(useShareLink). 앱인토스는 링크를 토스가 만들어 줘서
 * 만드는 동안 링크 자리에 스켈레톤, 실패하면 "링크 다시 만들기"를 보인다.
 *
 * - 제목은 피그마의 "오픈 완료!" 대신 **"오픈했어요"**. "오픈하기"를 눌렀으면 결과도 같은 말을 쓴다(frontend.md 문구 작성)
 * - 복사·공유 결과는 토스트가 아니라 **시트 안에** 보인다. 열린 `<dialog>` 위로는 토스트가 못 올라온다(9/22 개발일지)
 * - 피그마 `14`의 초록 "복사됐어요" 칸은 버튼이 아니라 상태 표시다. Button에 없는 모양을 새로 만들지 않고
 *   버튼 자리에 같은 크기의 상태 글자를 잠깐 띄운다
 */
export function OpenDoneSheet({ open, slug, truckName, onClose }: Props) {
  const titleId = useId();
  const descId = useId();

  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // 복사 · 공유는 영업 중 홈의 공유 카드와 같은 코드다. 실패 문구만 토스트가 아니라 시트 안에 보인다
  const share = useShareLink({ slug, truckName }, setError);

  // 시트가 사라지면 "복사했어요" 타이머도 같이 치운다
  useEffect(() => () => clearTimeout(timer.current), []);

  function close() {
    clearTimeout(timer.current);
    setCopied(false);
    setError(undefined);
    onClose();
  }

  async function handleCopy() {
    setError(undefined);
    if (!(await share.copy())) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }

  async function handleShare() {
    setError(undefined);
    await share.share();
  }

  return (
    <BottomSheet open={open} onClose={close} labelledBy={titleId} describedBy={descId}>
      <header className={styles.header}>
        <p className={styles.icon} aria-hidden="true">
          🎉
        </p>
        <h2 id={titleId} className={styles.title}>
          오픈했어요
        </h2>
        <p id={descId} className={styles.desc}>
          손님들이 지금 찾아올 수 있어요. 링크를 보내서 오늘 위치를 알려 주세요
        </p>
      </header>

      {share.status === "error" ? (
        <ShareLinkError onRetry={share.retry} />
      ) : share.link ? (
        <p className={styles.link} aria-label="손님에게 공유할 링크">
          {share.link}
        </p>
      ) : (
        // 앱인토스에서 토스가 링크를 만들어 주는 동안. 다 만들면 같은 크기의 주소 칸이 들어선다
        <p className={styles.link} aria-busy="true" aria-label="공유 링크를 만드는 중">
          <span className={`${styles.linkSkeleton} ${skeleton.bone}`} />
        </p>
      )}

      {/*
       * 공유가 주 행동이다(2026-11-11). 사장님은 이 링크를 카톡방에 보낸다.
       * 전에는 주황 "링크 복사하기"가 맨 위였고 바로 아래 노랑 "카카오톡"이 붙어서
       * 강조색 두 개가 같은 무게로 겨뤘다. 복사를 보조 버튼으로 내려 하나만 눈에 띄게 했다.
       */}
      <div className={styles.actions}>
        {/* 링크를 만들지 못했으면 누를 수 없는 두 버튼을 남기지 않는다. 위의 "링크 다시 만들기"와 "닫기"만 둔다 */}
        {share.status === "error" ? null : (
          <>
            <Button
              block
              variant={SHARE_BUTTON.variant}
              loading={share.sharing}
              disabled={!share.link}
              onClick={() => void handleShare()}
            >
              {SHARE_BUTTON.label}
            </Button>

            {copied ? (
              // 버튼 자리를 같은 크기로 잠깐 차지한다. 스크린리더에는 바뀐 순간 읽어 준다
              <p className={styles.copied} role="status">
                ✓ 링크를 복사했어요
              </p>
            ) : (
              <Button
                block
                variant="secondary"
                disabled={!share.link}
                onClick={() => void handleCopy()}
              >
                링크 복사하기
              </Button>
            )}
          </>
        )}

        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}

        <Button block variant="secondary" onClick={close}>
          닫기
        </Button>
      </div>
    </BottomSheet>
  );
}

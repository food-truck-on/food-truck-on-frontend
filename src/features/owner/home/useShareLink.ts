"use client";

import { useState } from "react";
import { shareToKakao } from "@/lib/kakao/share";

/**
 * 공유 링크를 손님에게 보내는 두 가지 — 복사 · 카카오톡.
 * 영업 중 홈의 공유 카드(ShareCard)와 오픈 직후 시트(OpenDoneSheet)가 같이 쓴다.
 *
 * 전에는 두 곳에 같은 코드가 따로 있었다(2026-12-01에 모음). 달랐던 것은 **결과를 어디에 보이는가**뿐이다.
 * 홈은 토스트로, 시트는 시트 안의 글자로 보인다 — 열린 `<dialog>` 위로는 토스트가 못 올라오기 때문이다.
 * 그래서 실패 문구를 받을 곳(`onError`)만 쓰는 쪽이 정한다.
 *
 * @param link    손님에게 보낼 전체 링크(lib/site.ts shareLinkFrom)
 * @param onError 실패 문구를 보일 곳. 홈은 토스트, 시트는 시트 안의 글자
 */
export function useShareLink(link: string, onError: (message: string) => void) {
  /** 카카오톡 공유 창을 여는 중. SDK를 처음 불러올 때 1~2초 걸린다 */
  const [sharing, setSharing] = useState(false);

  /** 링크를 복사한다. 됐으면 true — "복사했어요"를 어떻게 보일지는 쓰는 쪽이 정한다 */
  async function copy(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(link);
      return true;
    } catch {
      // 웹뷰나 http 환경에서는 클립보드가 막혀 있을 수 있다
      onError("링크를 복사하지 못했어요. 위 주소를 길게 눌러 복사해 주세요");
      return false;
    }
  }

  /** 카카오톡 공유 창을 띄운다. 창이 뜨는 게 곧 결과라 성공은 따로 알리지 않는다 */
  async function shareKakao(): Promise<void> {
    if (sharing) return;
    setSharing(true);
    try {
      await shareToKakao(link);
    } catch {
      onError("카카오톡을 열지 못했어요. 링크를 복사해서 카카오톡에 붙여 넣어 주세요");
    } finally {
      setSharing(false);
    }
  }

  return { sharing, copy, shareKakao };
}

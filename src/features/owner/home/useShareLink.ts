"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { shareMessage } from "@/features/customer/share/shareText";
import { isToss } from "@/lib/platform";
import { queryKeys } from "@/lib/query/keys";
import { screenState } from "@/lib/query/screenState";
import { webShareLink } from "@/lib/site";

/**
 * 공유 버튼. 웹은 카카오톡이 주 행동이다(2026-11-11). 앱인토스는 기기 공유 창이라 카카오톡이라고 부르지 않고
 * 주 버튼 모양을 쓴다. 피그마에는 앱인토스 공유 버튼이 없어 기존 Button variant로 정했다(2026-12-18).
 */
export const SHARE_BUTTON = isToss
  ? ({ label: "공유하기", variant: "primary" } as const)
  : ({ label: "카카오톡으로 공유하기", variant: "kakao" } as const);

/**
 * 토스 SDK 모듈을 불러온다. 앱인토스 빌드에서만 부른다.
 * 조건은 `isToss`가 아니라 환경 변수를 **이 파일에서** 직접 비교한다 — 그래야 웹 빌드가 아래 import를 잘라내
 * SDK 청크가 생기지 않는다(docs/frontend.md "SDK 격리").
 *
 * 삼항식으로 쓴다. `if (…) throw` 다음 줄에 `import()`를 두면 호출은 지워져도 부르는 곳 없는 SDK 청크가
 * 웹 빌드에 남았다(2026-12-18 빌드 산출물로 확인).
 */
function tossSdk(): Promise<typeof import("@/lib/platform/toss")> {
  return process.env.NEXT_PUBLIC_PLATFORM === "toss"
    ? import("@/lib/platform/toss")
    : Promise.reject(new Error("앱인토스 빌드에서만 토스 SDK를 불러온다"));
}

type Target = {
  /** 공유할 트럭의 슬러그. 풀어 둔(디코딩한) 글자다(lib/site.ts shareSlugFrom) */
  slug: string;
  /** 가게 이름. 앱인토스 공유 메시지의 첫 줄이 된다 */
  truckName: string;
};

/**
 * 손님에게 공유 링크를 보내는 두 가지 — 복사 · 공유.
 * 영업 중 홈의 공유 카드(ShareCard)와 오픈 직후 시트(OpenDoneSheet)가 같이 쓴다.
 *
 * 빌드마다 보내는 링크와 공유 방법이 다르다(product-rules.md "플랫폼", 2026-12-15 확정).
 *
 *   웹        https://…/t/takoyaki-dalin   바로 만든다       공유 = 카카오톡(lib/kakao/share.ts)
 *   앱인토스  토스 공유 링크(intoss://)     토스가 만들어 준다 공유 = 기기 공유 창(lib/platform/toss.ts)
 *
 * 토스 링크는 SDK를 거쳐 받아 와야 해서 데이터처럼 `useQuery`로 부르고 `status`로 네 상태를 가른다.
 * 웹은 늘 `success`다. 카카오 모듈과 토스 SDK는 누른 순간에 불러온다 — 다른 빌드에서는 불러오지 않는다.
 *
 * 홈은 실패를 토스트로, 시트는 시트 안의 글자로 보인다 — 열린 `<dialog>` 위로는 토스트가 못 올라오기 때문이다.
 * 그래서 실패 문구를 받을 곳(`onError`)만 쓰는 쪽이 정한다(2026-12-01에 두 곳의 코드를 모음).
 *
 * @param onError 실패 문구를 보일 곳. 홈은 토스트, 시트는 시트 안의 글자
 */
export function useShareLink({ slug, truckName }: Target, onError: (message: string) => void) {
  /** 공유 창을 여는 중. 카카오 SDK를 처음 불러올 때 1~2초 걸린다 */
  const [sharing, setSharing] = useState(false);

  const tossLink = useQuery({
    queryKey: queryKeys.tossShareLink(slug),
    // 웹 빌드는 부르지 않는다. isToss는 빌드할 때 정해지는 값이다
    queryFn: isToss
      ? async () => {
          const { createTossShareLink } = await tossSdk();
          return createTossShareLink(slug);
        }
      : skipToken,
    // 같은 트럭의 링크는 바뀌지 않는다. 앱을 쓰는 동안 한 번만 만든다
    staleTime: Infinity,
  });

  const link = isToss ? tossLink.data : webShareLink(slug);
  const status = isToss ? screenState(tossLink) : "success";

  /** 링크를 복사한다. 됐으면 true — "복사했어요"를 어떻게 보일지는 쓰는 쪽이 정한다 */
  async function copy(): Promise<boolean> {
    if (!link) return false;
    try {
      if (isToss) {
        const { tossCopy } = await tossSdk();
        await tossCopy(link);
      } else {
        await navigator.clipboard.writeText(link);
      }
      return true;
    } catch {
      // 웹뷰나 http 환경에서는 클립보드가 막혀 있을 수 있다. 토스에서는 클립보드 권한을 거절했을 때다
      onError("링크를 복사하지 못했어요. 위 주소를 길게 눌러 복사해 주세요");
      return false;
    }
  }

  /** 공유 창을 띄운다. 창이 뜨는 게 곧 결과라 성공은 따로 알리지 않는다 */
  async function share(): Promise<void> {
    if (sharing || !link) return;
    setSharing(true);
    try {
      if (isToss) {
        const { tossShare } = await tossSdk();
        await tossShare(shareMessage(truckName, link));
      } else {
        const { shareToKakao } = await import("@/lib/kakao/share");
        await shareToKakao(link);
      }
    } catch {
      onError(
        isToss
          ? "공유 창을 열지 못했어요. 링크를 복사해서 보내 주세요"
          : "카카오톡을 열지 못했어요. 링크를 복사해서 카카오톡에 붙여 넣어 주세요",
      );
    } finally {
      setSharing(false);
    }
  }

  return {
    /** 손님에게 보낼 링크. 앱인토스에서 아직 만들지 못했으면 undefined */
    link,
    /** 링크를 만드는 중 · 실패 · 준비됨. 웹은 늘 success */
    status,
    /** 링크 만들기를 다시 시도한다(앱인토스) */
    retry: () => void tossLink.refetch(),
    sharing,
    copy,
    share,
  };
}

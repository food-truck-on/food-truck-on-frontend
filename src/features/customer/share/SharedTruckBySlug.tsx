"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/Button/Button";
import { LoadError } from "@/components/StateMessage/LoadError";
import { StateMessage } from "@/components/StateMessage/StateMessage";
import { isUnreachableError } from "@/lib/api/customer";
import { getTruckBySlug } from "@/lib/api/truck";
import { parseScenario } from "@/lib/mock/mockFetch";
import { mockParam } from "@/lib/mock/scenario";
import { queryKeys } from "@/lib/query/keys";
import { screenState } from "@/lib/query/screenState";
import { SharedTruckScreen, SharedTruckSkeleton } from "./SharedTruckScreen";
import { TruckNotFound } from "./TruckNotFound";
import styles from "./SharedTruckScreen.module.css";

/**
 * 서버가 답하지 않을 때 저절로 다시 부르는 횟수와 간격.
 * 웹 공유 페이지의 기다리는 화면(WakingNotice)과 같은 값이다 — 한 번에 최대 15초(lib/api/client.ts) + 쉬는 2초.
 */
const MAX_WAKE_RETRIES = 8;
const WAKE_RETRY_GAP_MS = 2_000;

/**
 * 정적 공유 페이지 `/t?slug=…`의 본문. 슬러그를 주소의 쿼리에서 읽어 **브라우저에서** 트럭을 부른다(2026-12-16).
 *
 * 앱인토스는 서버 렌더링을 허용하지 않는다(CSR · SSG만). 정적 빌드는 슬러그를 미리 알 수 없어서
 * `/t/:slug`를 페이지로 만들어 둘 수 없다. 그래서 페이지 하나가 쿼리로 슬러그를 받는다.
 * 웹의 `/t/:slug`는 지금처럼 서버가 그린다 — 카카오톡 미리보기가 서버 HTML의 OG 태그를 읽기 때문이다.
 *
 * 네 상태(frontend.md "반드시 함께 구현할 것")
 *   로딩  스켈레톤. 서버가 답하지 않아 다시 부르는 중이면 "오래 걸리고 있어요"(웹의 WakingNotice와 같은 말)
 *   에러  서버가 오류로 답했거나, 여러 번 다시 불러도 답하지 않으면 LoadError
 *   없음  슬러그가 없거나 없는 트럭이면 TruckNotFound
 *   성공  SharedTruckScreen — 웹 공유 페이지와 같은 화면이다
 *
 * `useSearchParams`를 쓰므로 페이지가 Suspense로 감싼다(app/t/page.tsx). 감싸지 않으면 정적 빌드가 실패한다.
 */
export function SharedTruckBySlug() {
  const slug = useSearchParams().get("slug")?.trim() ?? "";
  if (!slug) return <TruckNotFound />;
  // 슬러그가 바뀌면(앱 안에서 다른 트럭으로 이동) 다시 부른 횟수도 처음부터 센다
  return <SharedTruckQuery key={slug} slug={slug} />;
}

function SharedTruckQuery({ slug }: { slug: string }) {
  /*
   * 주변 트럭 시트(TruckSheet)와 같은 키다. 시트에서 본 트럭은 이 페이지에서 바로 그려진다.
   * 서버가 아예 답하지 않은 것(잠들었다 깨어나는 중)만 다시 부른다. 오류로 답한 것은 다시 해도 같다.
   */
  const query = useQuery({
    queryKey: queryKeys.sharedTruck(slug),
    queryFn: () => getTruckBySlug(slug, parseScenario(mockParam("mock"))),
    retry: (failureCount, error) => isUnreachableError(error) && failureCount < MAX_WAKE_RETRIES,
    retryDelay: WAKE_RETRY_GAP_MS,
  });
  const view = screenState(query);

  if (view === "loading") {
    return query.failureCount > 0 ? <WakingMessage /> : <SharedTruckSkeleton />;
  }

  if (view === "error") {
    return (
      <main className={styles.screen}>
        <LoadError
          fill
          titleAs="h1"
          title="트럭 정보를 불러오지 못했어요"
          onRetry={() => void query.refetch()}
        />
      </main>
    );
  }

  if (!query.data) return <TruckNotFound />;
  return <SharedTruckScreen truck={query.data} />;
}

/**
 * 서버가 답하지 않아 다시 부르는 중. 손님이 잘못한 것도, 할 수 있는 것도 없으니 에러로 보이지 않고
 * 기다리면 열린다고 말한다. 다시 부르는 것은 React Query가 한다 — 버튼은 그동안 누를 수 없다.
 */
function WakingMessage() {
  return (
    <main className={styles.screen} aria-busy="true">
      <StateMessage
        fill
        titleAs="h1"
        role="status"
        title="트럭 정보를 불러오고 있어요"
        description="평소보다 오래 걸리고 있어요. 1분쯤 걸릴 수 있어요. 이 화면을 그대로 두면 준비되는 대로 저절로 열려요"
      >
        <Button variant="secondary" loading>
          다시 불러오기
        </Button>
      </StateMessage>
    </main>
  );
}

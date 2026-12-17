import { Button } from "@/components/Button/Button";
import { StateMessage } from "@/components/StateMessage/StateMessage";

/**
 * 앱인토스 공유 링크를 만들지 못했을 때 — 공유 카드(ShareCard)와 오픈 완료 시트(OpenDoneSheet)의 링크 자리에 놓인다.
 *
 * 링크는 토스 앱이 토스 서버를 거쳐 만들어 준다. 실패는 대개 연결 문제이고,
 * 토스 웹뷰가 아닌 곳(일반 브라우저)에서 열었을 때도 여기로 온다. 피그마에 없는 상태라 기존 조각(StateMessage · Button)으로 그렸다.
 */
export function ShareLinkError({ onRetry }: { onRetry: () => void }) {
  return (
    <StateMessage
      role="alert"
      variant="card"
      title="공유 링크를 만들지 못했어요"
      description="인터넷 연결을 확인한 뒤 다시 만들어 주세요"
    >
      <Button variant="secondary" onClick={onRetry}>
        링크 다시 만들기
      </Button>
    </StateMessage>
  );
}

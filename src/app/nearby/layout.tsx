import { ConnectionNotice } from "@/components/ConnectionNotice/ConnectionNotice";
import { QueryProvider } from "@/lib/query/QueryProvider";

/**
 * 주변 트럭(/nearby)은 React Query로 목록과 상세를 불러온다. 그 캐시를 여기서 감싼다.
 * 루트 레이아웃이 아니라 여기서 감싸는 까닭은 lib/query/QueryProvider.tsx에 있다 —
 * 공유 페이지(/t/:slug)가 쓰지 않는 코드를 내려받지 않게 하려는 것이다.
 */
export default function NearbyLayout({ children }: LayoutProps<"/nearby">) {
  return (
    <QueryProvider>
      {/* 연결이 끊겼거나 새로 받기에 실패했을 때 화면 위에 한 줄로 알린다 */}
      <ConnectionNotice />
      {children}
    </QueryProvider>
  );
}

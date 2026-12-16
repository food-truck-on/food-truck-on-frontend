import type { Metadata } from "next";
import { Suspense } from "react";
import { SharedTruckBySlug } from "@/features/customer/share/SharedTruckBySlug";
import { SharedTruckSkeleton } from "@/features/customer/share/SharedTruckScreen";
import { QueryProvider } from "@/lib/query/QueryProvider";

export const metadata: Metadata = {
  // 뒤에 " · 오늘 어디서 팔아요"가 붙는다(app/layout.tsx의 title.template)
  title: "오늘의 푸드트럭",
  // 웹에서는 /t/:slug와 같은 내용이라 검색에 두 번 나오지 않게 한다. 미리보기가 붙는 쪽은 /t/:slug다
  robots: { index: false },
};

/**
 * 정적 공유 페이지 `/t?slug=takoyaki-dalin`. 로그인 없이 연다(2026-12-16).
 *
 * 앱인토스 빌드는 정적 파일로만 나간다(output: "export"). 슬러그를 미리 알 수 없어 `/t/:slug`를 만들 수 없으니
 * 이 페이지 하나가 쿼리로 슬러그를 받아 브라우저에서 트럭을 부른다(features/customer/share/SharedTruckBySlug.tsx).
 * 웹 빌드에도 있지만 웹의 공유 링크는 여전히 서버가 그리는 `/t/:slug`다(app/t/[slug]/page.web.tsx).
 *
 * React Query를 여기서만 감싼다. `app/t/layout.tsx`로 감싸면 웹의 `/t/:slug`까지 그 코드를 내려받는다.
 * 목데이터 확인: /t?slug=takoyaki-dalin&mock=slow | error | empty | unreachable (lib/mock/mockFetch.ts)
 */
export default function SharedTruckQueryPage() {
  return (
    <QueryProvider>
      <Suspense fallback={<SharedTruckSkeleton />}>
        <SharedTruckBySlug />
      </Suspense>
    </QueryProvider>
  );
}

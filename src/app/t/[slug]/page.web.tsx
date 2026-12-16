import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SharedTruckScreen } from "@/features/customer/share/SharedTruckScreen";
import { shareDescription, shareTitle } from "@/features/customer/share/shareText";
import { WakingNotice } from "@/features/customer/share/WakingNotice";
import { parseScenario } from "@/lib/mock/mockFetch";
import { getSharedTruck, isUnreachableError } from "@/lib/api/customer";
import { normalizeSlug } from "@/lib/api/slug";
import { truckOgImage } from "@/lib/og/image";
import { siteName } from "@/lib/site";

/*
 * 이 페이지의 props. Next가 만들어 주는 `PageProps<"/t/[slug]">`를 쓰지 않고 직접 적는다(2026-12-16).
 * 이 파일은 웹 빌드에만 라우트가 된다(.web.tsx — next.config.ts). 앱인토스 빌드에는 `/t/[slug]` 라우트가 없어서
 * 그 이름으로 타입을 받으면 앱인토스 빌드의 타입 검사가 실패한다.
 */
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/*
 * 공유 링크로 들어오는 단일 트럭 페이지. 로그인 불필요.
 * 이 서비스의 핵심 진입점이라 다른 화면에 의존하지 않고 단독으로 완결돼야 한다.
 *
 * 서버에서 그린다 — 카카오톡 크롤러가 서버가 만든 HTML에서 OG 태그를 읽어 가기 때문이다.
 *
 * 네 상태
 *   로딩  loading.tsx    스켈레톤
 *   에러  error.tsx      다시 불러오기
 *         서버가 답하지 않을 때만 WakingNotice — 기다리는 화면이 저절로 다시 불러온다
 *   없음  not-found.tsx  잘못된 링크
 *   성공  이 파일         영업 중 · 준비 중 · 영업 종료 · 오늘은 쉬어요
 *
 * 데이터는 lib/api/customer.ts에서 온다. 목 슬러그 네 개(lib/mock/sharedTrucks.ts)는 목데이터,
 * 그 밖의 슬러그는 실제 API다(2026-11-17).
 * 목데이터 확인: 목 슬러그 주소 끝에 ?mock=slow | error | empty | unreachable (lib/mock/mockFetch.ts)
 */

/**
 * 카카오톡 미리보기 제목·설명·이미지. 본문과 같은 데이터를 쓴다 — getSharedTruck이 cache로 감싸져 있어 한 번만 불린다.
 *
 * 이미지는 같은 폴더의 opengraph-image/route.web.tsx가 그린다. 메타데이터 파일 규칙으로 두지 못해서
 * `og:image` 태그를 여기서 직접 붙인다(그 파일의 설명). 트럭을 못 불러온 경우에도 붙인다 —
 * 이미지 쪽이 서비스 이름 카드로 대신 그린다.
 */
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const { mock } = await searchParams;
  const images = [truckOgImage(normalizeSlug(slug))];

  let truck;
  try {
    truck = await getSharedTruck(slug, parseScenario(mock));
  } catch (error) {
    // 서버가 답하지 않으면 화면이 "기다리는 중"을 보인다(아래). 제목은 서비스 이름 그대로 둔다
    if (isUnreachableError(error)) return { openGraph: { images } };
    throw error;
  }
  if (!truck) return { title: "트럭을 찾을 수 없어요", openGraph: { images } };

  const title = shareTitle(truck);
  const description = shareDescription(truck);

  return {
    // "타코야끼 달인 · 영업 중" 그대로 쓴다. 루트의 title.template(" · 오늘 어디서 팔아요")을 붙이지 않는다
    title: { absolute: title },
    description,
    openGraph: {
      title,
      description,
      url: `/t/${slug}`,
      siteName,
      locale: "ko_KR",
      type: "website",
      images,
    },
  };
}
export default async function SharedTruckPage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const { mock } = await searchParams;

  let truck;
  try {
    truck = await getSharedTruck(slug, parseScenario(mock));
  } catch (error) {
    /*
     * 서버가 아예 답하지 않은 경우(시간 초과·연결 실패)는 에러 화면으로 보내지 않는다(2026-12-01).
     * 백엔드가 잠들어 있다가 깨어나는 중일 때가 대부분이라, 기다리는 화면이 저절로 다시 불러온다.
     * 서버가 오류로 답한 경우(500 등)는 전처럼 error.tsx로 간다.
     */
    if (isUnreachableError(error)) return <WakingNotice />;
    throw error;
  }
  if (!truck) notFound();

  return <SharedTruckScreen truck={truck} />;
}

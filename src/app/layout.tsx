import type { Metadata, Viewport } from "next";
import { Jua } from "next/font/google";
import { ToastProvider } from "@/components/Toast/Toast";
import { isToss } from "@/lib/platform";
import { siteName, siteUrl } from "@/lib/site";
/*
 * 프리텐다드 "다이나믹 서브셋" 스타일시트. next/font의 구글 폰트 목록에 없어서 패키지(pretendard)에서 가져온다.
 * - 한글을 92조각으로 나눠 두고 **화면에 실제로 나온 글자가 든 조각만** 내려받는다.
 *   서체 파일 하나를 통째로 받으면 2MB인데, 손님은 링크를 눌러 바로 봐야 한다
 * - 가변 서체라 굵기 400·500·600을 파일 하나로 쓴다
 * - 버전은 package.json에 못 박았다(1.3.9). 올릴 때는 거기만 바꾼다
 *
 * **우리 주소에서 내보낸다(2026-12-01).** 전에는 <head>의 <link>로 CDN(jsdelivr)에서 불러왔다.
 * 그 스타일시트는 받을 때까지 첫 화면을 막는데, 다른 서버라 연결을 새로 맺어야 했다(주소 찾기 + 보안 연결).
 * 모바일 데이터로 공유 링크를 처음 여는 손님에게 가장 비싼 구간이다. 지금은 앱의 CSS에 같이 묶여 연결이 하나 준다.
 * CDN이 느리거나 막혀도 영향이 없다. 서체 조각 파일(woff2)도 빌드할 때 우리 쪽으로 복사된다.
 */
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

/*
 * 서체는 둘이다(2026-11-15, styles/tokens.css "타이포그래피").
 *   제목용  주아체(Jua)   — next/font로 불러온다. Regular 한 가지 굵기뿐이다
 *   본문용  프리텐다드     — 위의 import로 불러온다
 * 굵기는 토큰(--font-body-strong 등)에 들어 있다. font-weight를 직접 쓰지 마라.
 */

const jua = Jua({
  variable: "--font-jua",
  weight: "400",
  display: "swap",
  // subsets를 지정하지 않는다. next/font의 폰트 목록에 주아체의 korean 서브셋이
  // 빠져 있어서(latin만 있다고 나온다) subsets: ["latin"]으로 두면 한글 글리프를
  // 아예 안 받아온다. 생략하면 구글이 주는 CSS 전체(=한글 포함)를 쓴다.
  // 대신 preload를 켤 수 없어 false로 둔다.
  preload: false,
});

export const metadata: Metadata = {
  // 미리보기 이미지·링크를 상대 주소로 써도 절대 주소로 바꿔 준다(lib/site.ts)
  metadataBase: siteUrl,
  // 화면마다 제목이 다르다(2026-12-01). 각 page.tsx가 "위치 정하기"만 적으면 "위치 정하기 · 오늘 어디서 팔아요"가 된다.
  // 전에는 사장님 화면·로그인이 전부 같은 제목이라 스크린리더와 방문 기록에서 화면을 구분할 수 없었다
  title: { default: siteName, template: `%s · ${siteName}` },
  description: "오늘 푸드트럭이 어디서 여는지 알려드려요",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // 웹뷰 안전영역(env(safe-area-inset-*))이 동작하려면 반드시 필요하다
  viewportFit: "cover",
  // 다크 모드를 만들지 않는다
  colorScheme: "light",
  /*
   * 핀치 줌은 토스 빌드에서만 막는다(2026-12-18, 앱인토스 검수 피드백 6단계).
   * 앱인토스는 미니앱 화면이 확대되지 않기를 요구한다. 웹은 저시력 사용자가 확대해서 읽을 수 있게 그대로 둔다.
   * 지도(Leaflet)는 브라우저 확대가 아니라 자체 터치 처리로 확대하지만, 토스 실기기에서 확인한다
   */
  ...(isToss ? { maximumScale: 1, userScalable: false } : {}),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  /*
   * suppressHydrationWarning — 브라우저 확장 프로그램이 서버 HTML이 화면에 붙기 전에
   * <html> · <body>에 속성을 끼워 넣으면 React가 "서버와 다르다"고 경고한다(2026-11-26).
   * 우리 코드가 만든 차이가 아니고 배포된 화면에는 영향이 없어 이 두 태그에서만 끈다.
   * 이 표시는 그 태그 자신의 속성에만 듣는다. 안쪽 화면의 불일치는 그대로 경고된다.
   */
  return (
    <html lang="ko" className={jua.variable} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <div className="app-shell">
          {/*
           * 어느 화면에서든 useToast()로 토스트를 띄울 수 있게 앱 전체를 감싼다.
           * React Query 캐시는 여기서 감싸지 않는다 — 데이터를 불러오는 구역(owner · nearby)의 레이아웃이 감싼다.
           * 공유 페이지(/t/:slug)가 쓰지 않는 코드를 내려받지 않게 하려는 것이다(lib/query/QueryProvider.tsx)
           */}
          <ToastProvider>{children}</ToastProvider>
        </div>
      </body>
    </html>
  );
}

import { notFound } from "next/navigation";

/**
 * 개발 전용 화면(/dev/…)의 문. **개발 서버(`npm run dev`)에서만 열린다.**
 * 배포 빌드에서는 없는 주소와 같은 "없는 페이지" 화면(app/not-found.tsx)이 뜬다.
 *
 * 전에는 배포 전에 폴더째 지우기로 했다. 지우면 깃허브와 로컬에서도 사라지는데,
 * 시험용 바로가기와 컴포넌트 모음은 리팩토링할 때 계속 쓴다. 그래서 지우지 않고 배포 주소에서만 막는다(2026-12-01).
 * 첫 화면의 "개발용 바로가기" 링크(app/page.tsx)도 같은 조건으로 개발 서버에서만 보인다.
 */
export default function DevLayout({ children }: LayoutProps<"/dev">) {
  if (process.env.NODE_ENV !== "development") notFound();
  return children;
}

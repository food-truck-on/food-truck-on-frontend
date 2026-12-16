import type { MetadataRoute } from "next";

/*
 * 빌드할 때 한 번 만든다. 앱인토스 빌드(output: "export")는 이 표시가 없으면 빌드가 멈춘다(2026-12-16).
 * 요청마다 달라지는 값을 쓰지 않아서 웹에서도 원래 정적이었다 — 동작은 같다.
 */
export const dynamic = "force-static";

/*
 * 검색 로봇 안내(/robots.txt). 2026-12-01 추가.
 *
 * 검색에 나와야 하는 것은 손님이 보는 화면뿐이다 — 시작 화면, 주변 트럭(/nearby), 공유 링크(/t/:slug).
 * 사장님 화면과 로그인은 로그인한 사장님만 쓰는 화면이라 검색 결과에 나올 이유가 없다.
 * /dev는 배포 주소에서 이미 "없는 페이지"지만(app/dev/layout.tsx) 여기서도 뺀다.
 *
 * 이건 **부탁**이지 잠금이 아니다. 사장님 화면을 지키는 것은 로그인 확인이다(app/owner/layout.tsx).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/owner", "/login", "/dev"],
    },
  };
}

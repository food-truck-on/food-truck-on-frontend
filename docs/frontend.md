# 프론트엔드

## 스택

- React
- 웹뷰(네이티브 껍데기 안의 브라우저)로 감싸서 앱으로 배포
- 손님용 공유 링크 페이지는 **일반 브라우저에서도 그대로 동작해야 한다**

**React를 쓴다. (확정 — 2026-09-08)**

**Next.js (App Router)를 쓴다. (확정 — 2026-09-09)**

공유 링크 `/t/:slug`의 카카오톡 미리보기(OG 태그)는 **서버에서 HTML을 만들어 줘야** 뜬다.
순수 CSR(Vite + React 등)로 만들면 카카오톡 크롤러가 빈 HTML을 받아가서 미리보기가 나오지 않는데,
`product-rules.md`가 이 미리보기를 필수로 규정하고 있다.
Vite로 가면 `/t/:slug`용 서버를 따로 세워야 해서 **배포 대상이 둘로 늘어난다.** Next.js는 하나로 끝난다.

- `/t/:slug`만 서버 렌더링하면 된다. 나머지 화면은 클라이언트 컴포넌트로 짜도 무방하다.
- OG 태그는 `generateMetadata`로 만든다.
- **백엔드와는 무관한 결정이다.** 백엔드(EC2 Node + Express)는 `/api/v1` JSON만 내려주고,
  Next.js는 화면 HTML만 만든다. 서로 HTTP로 대화하는 별개 프로그램이다.

**백엔드는 EC2 위의 자체 Node.js 서버다. Supabase는 쓰지 않는다. (확정 — 2026-09-08)**

따라서 소셜 로그인은 Supabase Auth가 아니라 **직접 구현**이다. 프론트가 받은 `code`를
`POST /api/v1/auth/social`에 넘기면 백엔드가 자체 JWT를 돌려준다.

**실제 API에 붙인다. (2026-12-11)** 명세가 확정돼 백엔드 Swagger(`{백엔드}/api/docs`)와 맞춰 화면을 하나씩 옮긴다.
전에는 "명세가 바뀔 수 있으니 API 호출 코드는 쓰지 마라"였다. 옮기는 순서: 로그인·토큰 재발급 → 내 트럭·오늘 세션 → 위치·영업시간·즐겨찾기 → 메뉴. **2026-12-12 사장님 화면 네 단계를 다 옮겼다.**

- 호출 코드는 `src/lib/api/`에 둔다. 화면은 `lib/api/*.ts`의 함수만 부르고 `lib/mock/`을 직접 부르지 않는다
- **환경 변수가 없으면 목데이터다.** 함수마다 `realApi`(lib/api/client.ts)로 가른다. 변수를 넣기 전의 배포본도 그대로 동작한다

| 변수 | 쓰는 곳 | 넣는 곳 |
|---|---|---|
| `API_BASE_URL` | 서버에서 그리는 공유 페이지 `/t/:slug` (lib/api/customer.ts) | `wrangler.jsonc` `vars` — 런타임 |
| `NEXT_PUBLIC_API_BASE_URL` | 브라우저가 부르는 나머지 전부 (lib/api/client.ts) | Cloudflare 빌드 변수 — 빌드할 때 박힌다 |
| `KAKAO_REST_API_KEY` · `GOOGLE_CLIENT_ID` | 로그인 버튼이 보내는 인증 페이지 주소 (lib/auth/social.ts). 카카오는 REST API 키, 구글은 OAuth 클라이언트 ID. 공개 값이다. 이름에 `NEXT_PUBLIC_`이 없어 `next.config.ts`의 `env`로 번들에 넣는다(예전 이름 `NEXT_PUBLIC_KAKAO_CLIENT_ID` · `NEXT_PUBLIC_GOOGLE_CLIENT_ID`) | Cloudflare 빌드 변수 |
| `NEXT_PUBLIC_KAKAO_JS_KEY` | 카카오톡 공유 (lib/kakao/share.ts). 카카오 JavaScript 키. 예전 이름 `NEXT_PUBLIC_KAKAO_MAP_KEY` | Cloudflare 빌드 변수 |
| `NEXT_PUBLIC_VWORLD_KEY` | 지도와 좌표→주소 (lib/map/vworld.ts). 브이월드 인증키. 공개 값이다(서비스 URL로 묶인다) | Cloudflare 빌드 변수 |

- **브라우저가 백엔드를 직접 부른다(CORS).** 백엔드 `CORS_ORIGINS`에 이 사이트 출처(`https://food-truck.cc`, 로컬 `http://localhost:3000`)가 들어 있어야 한다.
  우리 서버를 거치는 프록시로 하지 않는다 — 손님 API는 IP마다 1분 60회로 막는데, 프록시를 거치면 모든 손님이 한 IP로 보여 함께 막힌다
- **로그인 토큰이 만료돼 401이 오면 `apiFetch`가 한 번 재발급(AUTH-2)하고 다시 보낸다.** 동시에 여러 요청이 401을 받아도 재발급은 한 번이다(백엔드가 재발급마다 앞 토큰을 무효로 만든다).
  재발급도 거절되면 세션을 지우고 `UNAUTHORIZED` — `SessionExpiryWatcher`가 로그인으로 보낸다. 서버가 답하지 않은 것은 로그인이 풀린 게 아니므로 세션을 두고 `NETWORK_ERROR`
- **영업시간만 저장하는 API가 없다 (2026-12-12).** 영업시간은 위치 설정(LOCATION-4 `PUT /sessions/:id/location`)에 함께 보내는데,
  그 요청은 좌표가 필수이고 오늘 세션(STORE-SESSION-1)에는 좌표가 없다. 그래서 공유 페이지 API(CUSTOMER-2)로 오늘 좌표를 받아 함께 보낸다(`setSessionHours`).
  위치를 정하기 전엔 저장하지 못하고 "위치부터 정해 주세요"를 보인다. 백엔드가 세션에 좌표를 넣거나 영업시간만 받게 되면 이 우회를 지운다
- 목 슬러그 네 개(`takoyaki-dalin` 등)는 계속 목데이터로 답한다. 사장님 화면을 다 옮기면 지운다

**소셜 로그인 (2026-12-11)**

1. 로그인 버튼이 카카오·구글 인증 페이지로 보낸다. `redirect_uri`는 `{NEXT_PUBLIC_SITE_URL}/login/callback` — **쿼리 없이**
2. 인증 페이지가 `/login/callback?code=…&state=…`로 돌려보낸다
3. 콜백이 `state`를 확인하고 `code`를 `POST /auth/social`의 `provider_token`으로 넘긴다

- **redirect_uri는 백엔드 `OAUTH_REDIRECT_URI`와 한 글자도 다르면 안 된다.** 백엔드는 카카오·구글 모두 이 값 하나로 code를 바꾼다.
  그래서 어느 제공자인지는 주소가 아니라 `state` 앞부분(`kakao.…`)에 싣는다. 카카오·구글 개발자 콘솔의 Redirect URI에도 같은 값을 등록한다
- `state`의 무작위 부분은 sessionStorage에 두고 돌아왔을 때 비교한다. 다르면 백엔드에 보내지 않고 실패 화면이다(로그인 CSRF 방지)
- 로컬 개발에서 실제 로그인하면 배포 주소의 콜백으로 돌아간다. 로컬은 목 로그인으로 확인한다

> **백엔드 문서는 자체 서버를 전제한다 — 2026-09-08 확인**
> 백엔드 레포 세 문서 어디에도 Supabase·MySQL·PostgreSQL 언급이 없다(grep 0건). 명시된 건 "Node.js + MVP 패턴"뿐이다.
> `API_SPEC.md`에는 `POST /api/v1/auth/social`이 있고 **자체 JWT를 발급**한다. 20개 엔드포인트가 전부 `/api/v1` 아래에 있다.
> 즉 현재 명세만 보면 **Supabase Auth를 쓰지 않고 직접 구현하는 구조**다.
> `status.md`의 "Supabase, AWS EC2, MySQL"은 팀 대화에서 나온 것이고 백엔드 문서에는 근거가 없다. 확인이 필요하다.

## 데이터 불러오기

**화면이 데이터를 불러올 때 `useEffect` + `useState`를 쓰지 않는다. (확정 — 2026-11-26 회의)**

전에는 화면을 그린 뒤 `useEffect`에서 목데이터 함수를 부르고 결과를 `useState`에 넣었다.
화면을 옮길 때마다 처음부터 다시 불러오고, 같은 데이터를 화면마다 따로 들고, 로딩·에러·재시도를 화면마다 손으로 짰다.
클라이언트 코드가 늘수록 무거워진다.

대신 화면 종류에 따라 둘 중 하나로 부른다.

| 화면 | 불러오는 곳 | 이유 |
|---|---|---|
| 로그인 없이 누구나 보는 화면 — `/t/:slug` | **async 서버 컴포넌트** | 서버가 데이터를 넣은 HTML을 바로 보낸다. 브라우저 코드가 줄고 카카오톡 미리보기에도 필요하다 |
| 브라우저에만 있는 정보가 필요한 화면 — 사장님 화면 전부, `/nearby` | **TanStack Query(React Query)** | 로그인 토큰(localStorage)과 손님 위치(Geolocation)는 서버가 볼 수 없다 |

- **사장님 화면은 아직 서버 컴포넌트로 옮길 수 없다.** 토큰이 브라우저에 있어서 서버가 누가 로그인했는지 모른다.
  백엔드가 토큰을 httpOnly 쿠키로 내려주면 옮길 수 있다(`status.md` "로그인 토큰을 httpOnly 쿠키로", 미발송)
- **쿼리 함수는 `src/lib/api/`의 함수를 쓴다.** 그 함수가 `realApi`(백엔드 주소 유무)로 실제 API와 목데이터(`src/lib/mock/`)를 가른다.
  `/nearby`도 2026-12-12부터 이 방식이다(`src/lib/api/nearby.ts`) — 운영에서 목데이터가 보이면 안 된다
- 읽기는 `useQuery`, 저장·변경(오픈·마감·품절 토글·메뉴 추가 등)은 `useMutation`. 저장이 끝나면 그 데이터를 쓰는 쿼리를 새로 고친다
- `QueryClientProvider`는 **데이터를 불러오는 구역의 레이아웃**에서 감싼다 — `app/owner/layout.tsx` · `app/nearby/layout.tsx` · `app/login/callback/layout.web.tsx` (2026-12-01, 콜백은 2026-12-10).
  전에는 루트 레이아웃에서 앱 전체를 감쌌는데, 그러면 React Query를 쓰지 않는 공유 페이지(`/t/:slug`)까지 그 코드를 내려받는다.
  캐시는 브라우저에 하나뿐이라(`src/lib/query/QueryProvider.tsx`) 감싸는 곳이 여럿이어도 같은 데이터를 본다.
- 로그인 콜백(`features/auth/CallbackScreen.tsx`)은 화면에 들어오자마자 백엔드 로그인을 보내야 해서 `useMutation`의 `mutate`를 `useEffect`에서 한 번 부른다.
  성공·실패 상태는 `useMutation`이 들고, `useEffect`는 보내는 시점만 정한다. 인증 code는 한 번만 쓸 수 있어 개발 모드의 두 번 실행을 `useRef`로 막는다
  React Query를 쓰는 새 구역을 만들면 그 구역의 레이아웃에서 `QueryProvider`로 감싼다
- 화면 여러 곳이 같이 쓰는 쿼리는 키와 불러오는 함수를 한 쌍으로 묶어 둔다 — `src/lib/query/owner.ts`의 `todaySessionQuery` · `myFoodTruckQuery`.
  오늘 세션은 주소에 트럭 id가 들어가서 `ensureQueryData(myFoodTruckQuery)`로 내 트럭을 먼저 얻는다. 캐시에 있으면 요청이 한 번 더 나가지 않는다
  화면은 `useQuery(todaySessionQuery)`로 쓴다
- 쿼리 키는 `src/lib/query/keys.ts` 한 곳에 모은다. 같은 데이터를 화면마다 다른 키로 부르면 캐시가 나뉜다
- **"반드시 함께 구현할 것"의 네 상태는 그대로다.** 불러오는 중 → 스켈레톤, 실패 → 원인과 다시 불러오기 버튼, 빈 목록 → 다음 행동 안내
  - 로딩·에러·성공은 `screenState(쿼리…)`(`src/lib/query/screenState.ts`)로 가른다. `isPending`·`isError`로 직접 가르면
    "다시 불러오기"를 눌러도 에러 화면이 남는다. React Query는 다시 부르는 동안에도 error 상태를 유지하기 때문이다
- 저장 결과는 그 데이터를 쓰는 캐시에 바로 넣는다(`setQueryData`). 위치를 정하면 홈의 "위치" 줄이 다시 불러오지 않아도 바뀐다.
  저장이 다른 데이터를 함께 바꾸면(메뉴를 넣으면 오늘 세션의 메뉴 요약이 바뀐다) 그 쿼리를 새로 받는다(`invalidateQueries`)
- **품절 토글은 누르는 순간 바뀐다(2026-12-01).** 서버 답을 기다리지 않고 캐시를 먼저 고치고, 실패하면 되돌린 뒤 토스트로 알린다(`MenuScreen`).
  답이 올 때까지 같은 메뉴만 막는다. 다른 메뉴는 바로 누를 수 있다
- 받아 둔 데이터가 있는데 새로 받기에 실패했거나 기기가 오프라인이면 화면 위에 한 줄로 알린다 — `ConnectionNotice`.
  React Query를 쓰는 구역의 레이아웃이 `QueryProvider` 안에 둔다
- 개발용 바로가기(`/dev/shortcuts`)는 `<a>`로 페이지를 새로 불러온다. 받아 둔 캐시가 `?mock=error` 같은 상황을 가리지 않게
- **주소 끝의 시험용 값(`?mock=` `?session=` `?truck=` `?at=`)은 개발 서버에서만 듣는다(2026-12-01).** 배포본에서는 환경 변수
  `NEXT_PUBLIC_MOCK_SCENARIOS=on`을 넣고 다시 배포했을 때만 듣는다. 읽는 곳은 `src/lib/mock/scenario.ts` 하나다 — 주소창을 직접 읽지 마라
- `useEffect`는 데이터가 아니라 **브라우저와 맞추는 일**에만 쓴다. 타이머, 시트 여닫기, 스크롤·터치 이벤트, 권한 상태 확인 같은 것

## 앱인토스 (2026-12-15, 0단계 기반)

- **플랫폼 분기 (`src/lib/platform/index.ts`)**: `NEXT_PUBLIC_PLATFORM === "toss"`일 때만 `isToss`가 `true`다. 콘솔 등록 앱 이름은 `foodtruck-on` (`NEXT_PUBLIC_TOSS_APP_NAME`).
- **SDK 격리 (`src/lib/platform/toss.ts`)**: `@apps-in-toss/web-framework`(3.13.0)는 이 파일에서만 import한다. 다른 화면은 토스 빌드일 때만 `await import("@/lib/platform/toss")`로 불러와 일반 웹 번들에 SDK가 들어가지 않게 한다.
  - **그 `import()` 바로 앞의 조건은 `process.env.NEXT_PUBLIC_PLATFORM === "toss"`로 같은 파일에서 직접 비교한다(2026-12-18).** `isToss`를 import해 조건으로 쓰면 런타임에는 불리지 않아도 번들러가 import를 잘라내지 못해 웹 빌드에 SDK 청크가 생긴다. 화면을 그릴지 말지 같은 다른 분기는 `isToss`를 그대로 쓴다
  - 웹 빌드에서도 이 비교가 상수로 접히도록 `next.config.ts`의 `env`가 `NEXT_PUBLIC_PLATFORM`을 빈 값으로 박는다. 값이 없는 `NEXT_PUBLIC_` 변수는 Next가 코드에 박지 않는다
  - 확인: 웹 빌드 뒤 `grep -rl __appsInTossConstants .next/static`이 아무것도 내지 않아야 한다
  - 함수가 SDK 모듈을 돌려줘야 하면 `조건 ? import(…) : Promise.reject(…)` 삼항식으로 쓴다(`useShareLink`의 `tossSdk`). `if (…) throw` 다음 줄에 `import()`를 두면 호출은 지워져도 부르는 곳 없는 SDK 청크가 남았다(2026-12-18)
  - 웹뷰 안인지(`isTossWebView()`)는 SDK 없이 `src/lib/platform/index.ts`에서 동기적으로 본다. SDK 브리지가 호출 전에 보는 조건(`window.ReactNativeWebView`)과 같다
- **실행 환경 (2026-12-18, 6단계)**:
  - 핀치 줌: 토스 빌드만 `viewport`에 `maximumScale: 1` · `userScalable: false`(`app/layout.tsx`). 웹은 접근성 때문에 확대를 막지 않는다. Leaflet 지도의 두 손가락 확대가 계속 되는지는 토스 실기기에서 확인한다
  - 외부 링크: `Button`의 `external`은 토스 빌드에서 `TossExternalLink`로 그린다. 앱인토스 웹뷰 안이면 기본 이동을 막고 SDK `Device.openURL(href)`(`toss.ts` `openExternalURL`)로 연다. 웹뷰가 아니면 막지 않아 웹과 같은 `target="_blank"` 링크이고, SDK 호출이 실패하면 `window.open(href, "_blank")`로 연다. 앱 밖으로 나가는 링크는 이 `Button`을 거친다 — `<a target="_blank">`를 따로 쓰지 않는다
  - 토스 Origin의 `CORS_ORIGINS`(백엔드) · 브이월드 서비스 URL 등록은 0단계에서 실제 Origin을 확인한 뒤에 한다
- **설정·빌드**: 루트 `apps-in-toss.config.ts`(`webBundleDir: "out"`)와 `npm run build:toss`(`scripts/build-toss.mjs`).
  `NEXT_PUBLIC_API_BASE_URL`이 비어 있으면 빌드를 멈춘다 — 목데이터가 든 번들이 나가지 않게. 로컬 시험은 `TOSS_ALLOW_MOCK=1 npm run build:toss`(`ait build`는 건너뛰고 `out/`만 만든다)
- **정적 export (2026-12-16, 1단계)**: 앱인토스는 서버 렌더링을 허용하지 않는다(CSR · SSG만). 토스 빌드만 `output: "export"` · `trailingSlash: true` · `images.unoptimized`이고 `headers()`는 없다(next.config.ts). 웹 빌드는 그대로다.
  - **웹에서만 쓰는 라우트 파일은 이름 끝을 `.web.tsx`로 둔다** — `app/t/[slug]/*`(서버 렌더링 + 카카오톡 미리보기), `app/login/callback/*`. `pageExtensions`가 빌드마다 다른 쪽 이름을 라우트에서 뺀다. 앱인토스에서만 쓸 파일은 `.toss.tsx`
  - **`.web.tsx` 파일에서는 `PageProps<"/…">` · `LayoutProps<"/…">` · `RouteContext<"/…">`를 쓰지 않는다.** 토스 빌드에는 그 라우트가 없어서 타입 검사가 실패한다. props 타입을 직접 적는다
  - **메타데이터 파일(`opengraph-image` 등)에는 `.web`을 붙일 수 없다.** Next가 규칙 파일로 알아보지 못하고 `/opengraph-image.web`이라는 주소로 만든다. 그래서 미리보기 이미지는 라우트 핸들러(`app/t/[slug]/opengraph-image/route.web.tsx`)로 두고 `og:image`는 `generateMetadata`가 붙인다(`lib/og/image.ts`)
  - 메타데이터 라우트(`robots.ts` · `icon.tsx` · `apple-icon.tsx`)는 `export const dynamic = "force-static"`이 있어야 토스 빌드가 통과한다
  - 공유 페이지는 정적판 `/t?slug=`(`app/t/page.tsx`)가 맡는다. 사장님 홈의 "내 가게 페이지 미리보기"는 빌드에 맞는 경로로 간다(`lib/site.ts` `truckPath`)
  - 토스 빌드에는 로그인 콜백이 없어서 **3단계(토스 로그인) 전까지 토스 빌드에서는 로그인할 수 없다**
  - `npm run build:toss`는 시작할 때 `.next-e2e/types`를 지운다. `tsconfig.json`이 그 폴더도 검사하는데 웹 빌드 타입이라 `npm run e2e` 뒤에 토스 빌드가 타입 검사에서 실패했다(2026-12-17)
- **약관 (2026-12-17~18, 2단계)**: `/terms` · `/privacy` · `/location-terms`(위치기반서비스 이용약관)는 정적 페이지로 두 빌드에 모두 있다. 본문은 `features/legal/terms.ts` · `privacy.ts` · `locationTerms.ts`, 화면은 `LegalDocument`.
  - 운영자 정보(이름 · 책임자 · 문의 메일 · 시행일)는 `features/legal/legal.ts`의 `OPERATOR` 한 곳에 둔다(2026-12-18 확정)
  - 아직 받지 못한 사실(백엔드 확인 사항 · 위치기반서비스사업 신고 정보)은 같은 파일에 `pending("무엇")`으로 둔다. 화면에 "확인 필요: 무엇"이 강조돼 보이고, `npm run build:toss`는 이 표시가 남으면 `ait build` 전에 멈춘다. 문장을 지어내 채우지 않는다
  - 링크와 동의 안내(`LegalLinks.tsx`): 시작 화면 아래에 세 링크, 로그인 버튼 아래에 "시작하면 이용약관과 위치기반서비스 이용약관에 동의하고 개인정보처리방침을 확인한 것으로 봐요", 손님 위치 안내 화면(`/nearby`) 버튼 아래에 "'내 위치로 찾기'를 누르면 위치기반서비스 이용약관에 동의한 것으로 봐요"
  - **위치정보법 (2026-12-18 사용자 결정 "필요하다")**: 손님 주변 찾기와 사장님 "현재 위치"가 개인위치정보를 쓴다. 위치를 쓰는 곳을 새로 만들면 위치기반서비스 이용약관과 동의 안내를 함께 고친다
  - 본문은 코드에서 확인한 사실로만 썼다(근거는 `privacy.ts` 머리 주석). 로그인 방식 · 저장 항목 · 외부 서비스가 바뀌면 함께 고친다. 토스 로그인(3단계)을 붙이면 로그인 항목과 처리 위탁에 토스를 더한다
- **공유 링크 (2026-12-18, 4단계)**: 앱인토스 빌드는 `intoss://` 링크만 공유한다(product-rules.md "플랫폼"). 웹 빌드는 그대로 복사 + 카카오톡.
  - `useShareLink({ slug, truckName }, onError)`(`features/owner/home/`)가 두 빌드를 가른다. 공유 카드(`ShareCard`)와 오픈 완료 시트(`OpenDoneSheet`)가 같이 쓴다
  - 토스: `tossDeepLink(slug)`(`intoss://foodtruck-on/t?slug=…`, `lib/site.ts`)를 SDK `Share.createLink`로 감싸 공유 링크를 받는다(`createTossShareLink`). 링크는 `useQuery(queryKeys.tossShareLink(slug))`로 한 번만 만들고, 만드는 동안 스켈레톤 · 실패하면 "링크 다시 만들기"(`ShareLinkError`)
  - 토스 버튼은 "공유하기"(주 버튼, 기기 공유 창 `Share.sendMessage`) + "링크 복사하기"(`Clipboard.setText`). 메시지는 `shareMessage` — "{가게 이름} 오늘 위치 보기" 다음 줄에 링크. 카카오 모듈(`lib/kakao/share.ts`)은 웹에서 누른 순간에만 불러온다
  - SDK 3.13.0에서 `getTossShareLink` · `share` · `setClipboardText`는 deprecated다. 같은 네이티브 함수를 부르는 `Share.createLink` · `Share.sendMessage` · `Clipboard.setText`를 쓴다
  - 미리보기 이미지는 웹 배포본의 `/t/{slug}/opengraph-image`를 절대 주소로 붙인다(`shareOgImageUrl`). **토스 빌드에도 `NEXT_PUBLIC_SITE_URL`에 웹 주소(https)를 넣는다.** https가 아니면 이미지 없이 링크만 만든다. 토스 앱 Android 5.240.0 · iOS 5.239.0 미만은 이미지 없이 만든다(SDK가 알아서 고른다)
  - 일반 브라우저로 토스 빌드를 열면 링크 만들기가 실패해 "공유 링크를 만들지 못했어요"가 보인다. 정상이다
- **일반 브라우저에서 SDK 호출 결과 (SDK 3.13.0 소스 확인)**: `import` 자체는 부수효과가 없지만, 상수 함수(`getOperationalEnvironment` 등)는 `window.__appsInTossConstants`가 없어 `TypeError`를, 비동기 브리지 함수(`appLogin` 등)는 `window.ReactNativeWebView == null` 검사에서 `Error("apps-in-toss 웹뷰 환경이 아니에요…")`를 동기적으로 던진다.
- **샌드박스 앱·콘솔 QR 확인 대기 (1단계 정적 export 이후 실기 확인)**:
  - `intoss://foodtruck-on/t?slug=abc` 진입 시 웹뷰가 `/t?slug=abc`로 열리는지 (`t.html` vs `t/index.html` → `trailingSlash` 결정)
  - 내비게이션 바 뒤로가기(`withBackButton: true`)가 브라우저 history를 따라가는지
  - 토스 웹뷰의 실제 `window.location.origin` 값 (CORS·브이월드 출처 등록용)
  - (4단계) "공유하기"를 누르면 기기 공유 창이 뜨고 메시지에 토스 링크가 들어 있는지, 공유 창을 닫으면(취소) SDK가 실패로 돌려주는지 — 실패로 오면 "공유 창을 열지 못했어요"가 잘못 뜬다
  - (4단계) 다른 폰에서 그 링크를 누르면 토스에서 해당 트럭이 열리고 뒤로가기는 종료인지. 처음 복사할 때 클립보드 권한을 묻는지

## 폴더 구조

```
src/
  app/            라우트 단위 화면 (App Router). 폴더 이름이 곧 URL이다
  components/     공통 컴포넌트 (Button, TextInput, Toggle …)
  features/       도메인별 묶음 (owner/, customer/, auth/)
  styles/         tokens.css — 디자인 토큰 정의. 여기 외에 색을 쓰지 마라
  lib/            API 클라이언트, 지도 래퍼, 유틸 (mock/ 목데이터, query/ 쿼리 키 포함)
```

**백엔드 응답 타입(`lib/api/types.ts`)과 `ApiError`(`lib/api/error.ts`)는 `lib/api/`에 둔다. (2026-12-01)**
전에는 `lib/mock/`에 있었다. 실제 API(`lib/api/customer.ts`)와 화면이 쓰는 것이 mock 폴더에 있으면 연동하는 날 그 폴더를 걷어낼 수 없다.
`lib/mock/`에는 목데이터 함수와 시험용 값 읽기(`scenario.ts`)만 남긴다.

**`src/pages/`를 만들지 마라.** Next.js가 그 이름을 구형 Pages Router로 인식해서
App Router와 충돌한다. 라우트 화면은 전부 `src/app/` 아래에 둔다.

## 라우팅

| 경로 | 파일 | 설명 |
|---|---|---|
| `/` | `app/page.tsx` | 스플래시 → 역할 선택 |
| `/login` | `app/login/page.tsx` | 사장님 로그인 |
| `/login/callback` | `app/login/callback/page.web.tsx` | 카카오·구글 인증에서 돌아오는 자리. 로딩 · 취소 · 실패 (2026-11-05 추가). **웹 빌드에만 있다** |
| `/owner` | `app/owner/page.tsx` | 사장님 홈. 로그인 필수. 하단 탭 `home` |
| `/owner/location` | `app/owner/location/page.tsx` | 위치 정하기. 하단 탭 `location` |
| `/owner/menu` | `app/owner/menu/page.tsx` | 메뉴 정하기. 하단 탭 `menu` |
| `/owner/setup` | `app/owner/setup/page.tsx` | 가게 이름 등록. 트럭이 없는 사장님만 온다 — 홈이 보낸다. 하단 탭 없음 (2026-11-17 추가) |
| `/nearby` | `app/nearby/page.tsx` | 손님 — 주변 트럭 지도 + 목록 + 상세 시트. 로그인 불필요. 하단 탭 없음. 목데이터 (2026-11-30 구현) |
| `/t/:slug` | `app/t/[slug]/page.web.tsx` | **공유 링크로 들어오는 단일 트럭 페이지. 로그인 불필요.** 서버가 그린다(카카오톡 미리보기). **웹 빌드에만 있다** |
| `/t?slug=` | `app/t/page.tsx` | 같은 트럭 페이지의 정적판. 쿼리로 받은 슬러그로 브라우저가 트럭을 부른다. 앱인토스 빌드의 공유 페이지 (2026-12-16 추가) |
| `/terms` | `app/terms/page.tsx` | 이용약관. 시작 화면 · 로그인 화면에서 링크. 앱인토스 콘솔에 등록하는 주소 (2026-12-17 추가) |
| `/privacy` | `app/privacy/page.tsx` | 개인정보처리방침. 시작 화면 · 로그인 화면에서 링크. 앱인토스 콘솔에 등록하는 주소 (2026-12-17 추가) |
| `/location-terms` | `app/location-terms/page.tsx` | 위치기반서비스 이용약관(위치정보법). 시작 화면 · 로그인 화면 · 손님 위치 안내 화면에서 링크 (2026-12-18 추가) |
| `/dev/components` | `app/dev/components/page.tsx` | 공통 컴포넌트·토큰 확인용. **개발 전용 — 개발 서버에서만 열린다** |
| `/dev/shortcuts` | `app/dev/shortcuts/page.tsx` | 화면·목데이터 상황 바로가기, 목 로그아웃. **개발 전용 — 개발 서버에서만 열린다** (2026-11-05 추가) |

**`/dev`는 지우지 않고 배포 주소에서만 막는다. (2026-12-01)** 전에는 배포 전에 폴더째 지우기로 했다.
지우면 깃허브와 로컬에서도 사라지는데, 시험용 바로가기와 컴포넌트 모음은 리팩토링할 때 계속 쓴다.
`app/dev/layout.tsx`가 개발 서버(`npm run dev`)가 아니면 "없는 페이지"를 보인다. `/dev` 아래에 새 화면을 두면 저절로 같이 막힌다

`/t/:slug`는 이 서비스의 핵심 진입점이다. 다른 화면에 의존하지 않고 단독으로 완결돼야 한다.

화면이 아닌 파일 (2026-12-01 추가)

| 파일 | 설명 |
|---|---|
| `app/error.tsx` | 화면을 그리다 예외가 났을 때. 없으면 Next 기본 영문 화면이 뜬다. `/t/:slug`는 자기 `error.tsx`가 먼저 받는다 |
| `app/global-error.tsx` | 루트 레이아웃 자체가 깨졌을 때. 레이아웃을 대신하므로 `<html>` · 전역 스타일을 직접 갖는다 |
| `app/robots.ts` | `/robots.txt`. 사장님 화면 · 로그인 · `/dev`를 검색에서 뺀다 |
| `next.config.ts`의 `headers()` | 모든 응답의 보안 헤더. CSP는 아직 막지 않고 보고만 한다(Report-Only) — 강제로 바꾸는 순서가 파일에 적혀 있다 |

**`/t/:slug`는 서버가 답하지 않으면 에러 대신 기다리는 화면을 보인다. (2026-12-01)**
백엔드 서버는 한동안 요청이 없으면 잠든다(깨어나는 데 34~82초). 그때는 `WakingNotice`가 "평소보다 오래 걸리고 있어요"를 보이고
저절로 다시 불러온다(최대 8번). 서버가 오류로 **답한** 경우(500 등)만 `error.tsx`로 간다. 카카오톡 미리보기 이미지는 3초만 기다리고 서비스 이름 카드로 대신한다.
근본 해결은 서버를 재우지 않는 것이다 — 외부에서 10분마다 깨우는 핑을 걸어 두면 이 화면을 볼 일이 없다(코드 밖의 일, 미설정).

## 디자인 토큰 사용

`src/styles/tokens.css` 한 곳에서만 색·간격·글자 크기를 정의한다.
컴포넌트 CSS에서 hex 값이나 px 숫자를 직접 쓰면 잘못된 코드다. 자세한 규칙은 `design-system.md`.

## 소셜 로그인

구글·카카오 OAuth를 쓴다.

- **`client secret`을 프론트 코드에 절대 넣지 마라.** 프론트 번들은 사용자가 전부 볼 수 있다. secret은 백엔드만 보관한다.
- 프론트가 하는 일은 인증 페이지로 보내기 → 돌아온 `code`를 백엔드에 넘기기 → 결과 세션 저장, 이 세 가지뿐이다.
- **로그인이 풀리면(401) 한 곳에서 받는다. (2026-12-01)** 사장님 화면의 어느 요청이든 `UNAUTHORIZED`가 오면 `SessionExpiryWatcher`가
  세션과 캐시를 지우고 "로그인이 풀렸어요"를 알린 뒤 로그인 화면으로 보낸다. 화면마다 따로 처리하지 마라.
  `hasSession()`은 저장된 값에 토큰이 들어 있을 때만 로그인으로 본다. 토큰이 진짜인지는 서버만 안다
- **구글은 앱에 임베드된 웹뷰에서 OAuth를 차단한다**(`disallowed_useragent`). 로그인은 외부 브라우저(Android Custom Tabs / iOS SFSafariViewController)나 네이티브 SDK로 띄워야 한다. 웹뷰 안에서 그대로 열지 마라.
- 인증 페이지를 다녀오는 사이의 로딩 화면, 사용자 취소, 실패 상태를 반드시 구현한다.

## 지도

**브이월드**(국토교통부 공간정보 오픈플랫폼) 배경지도를 **Leaflet**으로 그린다 (2026-12-12, 카카오맵에서 옮김).
카카오맵은 개발자 계정당 앱 하나만 무료이고, 두 번째 앱부터 비즈월렛(신용카드 자동 결제)이 필요해서 옮겼다.

- 화면은 `lib/map/`만 거친다. `vworld.ts`(상태·타일 주소·좌표→주소), `MapView.tsx`(지도·핀), `address.ts`(응답에서 주소 고르기)
- Leaflet은 서버에서 불러오면 깨진다. `useMapStatus()`가 브라우저에서 불러와 `"ready"`일 때 `MapView`에 넘긴다. 화면에서 `leaflet`을 직접 import하지 마라
- 기본 마커 그림은 브랜드 표현이 안 되므로 **`MapOverlay`로 커스텀 핀**을 만든다. 누르는 핀(버튼)에는 `pointer-events: auto`를 준다
- 핀은 상태별로 다르다: 영업 중 / 준비 중, 선택됨 / 선택 안 됨.
- 확대 단계는 Leaflet 기준(6~19, 클수록 가깝다). 카카오 level 4 ≈ 16, level 5 ≈ 15
- **인증키 발급 때 적은 서비스 URL에서만 동작한다.** 로컬 개발 주소와 배포 주소를 모두 등록한다. 인증키는 유효기간이 있어 연장해야 한다
- 좌표 → 주소는 브이월드 주소 API를 **JSONP(script 태그)**로 부른다. CORS 헤더가 없어 fetch로는 못 부르고,
  Cloudflare Worker에서 중계하면 해외·클라우드 IP 차단에 걸린다는 보고가 있다
- 출처 표기(`© 브이월드(국토교통부)`, 지도 오른쪽 아래)를 가리거나 지우지 않는다 (브이월드 이용약관 제13조)
- 장소 검색(아직 없음)은 어떤 API를 쓸지 정하지 않았다.

## 웹뷰 대응

- 안전영역: `env(safe-area-inset-top/bottom)` 적용
- 키보드가 올라올 때 하단 고정 버튼이 가려지지 않게 처리
- 뒤로가기: 웹 히스토리와 네이티브 뒤로가기의 동작을 일치시킨다
- iOS 고무줄 스크롤(bounce)로 배경이 드러나지 않게 처리

## 반드시 함께 구현할 것

정상 경로만 만들고 끝내지 마라. 데이터를 불러오는 모든 화면은 아래 네 상태를 갖는다.

- **로딩** — 스켈레톤 UI
- **에러** — 네트워크 끊김, 서버 오류. 무엇이 잘못됐고 어떻게 하면 되는지 알려준다
- **빈 상태** — 주변에 트럭 0개, 메뉴 0개
- **성공** — 정상 데이터

추가로 토스트("저장했어요", "링크를 복사했어요")와 확인 다이얼로그("메뉴를 삭제할까요?")를 공통 컴포넌트로 만든다.

**에러 · 빈 상태 · 스켈레톤은 공용 조각으로 그린다. (2026-12-01)** 전에는 화면 7곳에 같은 블록과 CSS가 복사돼 있었다.

| 상태 | 쓰는 것 |
|---|---|
| 불러오기 실패 | `LoadError` (`src/components/StateMessage/`) — 제목과 `onRetry`만 준다. 문구는 정해져 있고, 기기가 오프라인이면 그렇게 말한다 |
| 빈 상태 · 그 밖의 안내 | `StateMessage` — 제목 · 설명 · (있으면) 다음 행동 버튼. 놓이는 자리에 따라 `variant`로 여백만 고른다 |
| 로딩 | 화면의 CSS는 막대의 **크기만** 정하고, 바탕과 깜빡임은 `skeleton.bone`(`src/components/Skeleton/`)을 함께 붙인다 |

새 화면에서 `.message` · `@keyframes pulse`를 다시 만들지 마라.

## 문구 작성

- 버튼은 **누르면 무슨 일이 일어나는지** 말한다. "확인"이 아니라 "오픈하기".
- 같은 동작은 전체 흐름에서 같은 단어를 쓴다. "오픈하기"를 눌렀으면 토스트도 "오픈했어요".
- 에러는 사과하지 말고 원인과 해결책을 말한다.
- 빈 화면은 다음 행동을 안내한다.

## 완료 기준

작업을 끝냈다고 보고하기 전에:

- [ ] `npm run lint` 통과
- [ ] 순수 함수(시각 계산 · 거리 · 오픈 조건 등)를 고쳤으면 `npm test` 통과. 테스트는 확인하는 파일 옆에 둔다(`time.ts` ↔ `time.test.ts`)
- [ ] 화면 · 흐름을 고쳤으면 `npm run e2e` 통과. 새 흐름이면 `e2e/`에 테스트를 더한다(docs/testing.md)
- [ ] 360px 폭에서 깨지지 않음 — 가로 넘침은 `e2e/layout-360.spec.ts`가 본다. 글자 잘림 등 모양은 눈으로 본다
- [ ] 하드코딩된 색·간격 없음
- [ ] 로딩·에러·빈 상태가 있음

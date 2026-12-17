# 앱인토스 입점 구현 계획

- 작성: 2026-12-13
- 상태: 아래 "진행 상황" 표 (2026-12-18 기준)
- 근거: 이 레포의 코드, 설치된 Next 16 문서(`node_modules/next/dist/docs/`), 앱인토스 공식 문서(developers-apps-in-toss.toss.im, 2026-12-13 조회)

## 진행 상황

단계가 바뀌면 이 표부터 고친다. ✅ 완료 · 🟡 코드는 끝났고 확인·정보 대기 · ⬜ 시작 전

| 단계 | 상태 | 한 것 | 남은 것 (누가) |
|---|---|---|---|
| 0 기반 | 🟡 | 플랫폼 플래그 · SDK 격리 · `apps-in-toss.config.ts` · 환경 변수 예시 · `.ait` 무시 (PR #33, #35). 일반 브라우저에서 SDK를 부르면 어떻게 되는지는 소스로 확인해 `frontend.md`에 적었다 | 샌드박스 앱으로 확인 3가지: 딥링크 경로, 뒤로가기와 history, 실제 Origin (사용자). 백엔드 주소를 넣고 `npm run build:toss`로 `.ait` 생성 (사용자) |
| 1 정적 export | ✅ | 토스 빌드 정적 export, `/t?slug=` 공유 페이지, 웹 전용 라우트 `.web.tsx` 분리, `getTruckBySlug`, `truckPath` (PR #33, 2026-12-16) | `trailingSlash: true`는 0단계 딥링크 확인 뒤 확정 |
| 2 약관 | 🟡 | `/terms` · `/privacy` · `/location-terms`, 시작·로그인·손님 위치 화면의 동의 안내, 빈칸이 남으면 `build:toss`가 멈추는 검사 (PR #36, #38, 2026-12-17~18). 이용약관은 빈칸 없음 | 백엔드 답 6개 (`legal.ts` `BACKEND_FACTS`). 위치기반서비스사업 신고 뒤 주소·신고번호 (사용자). 동의 방식 · 만 14세 미만 조항 법적 검토 (사용자). 앱인토스 콘솔에 약관 URL 등록 (사용자) |
| 3 토스 로그인 | ⬜ | | 백엔드 작업 담당 · `POST /auth/social` 확장 합의 · mTLS 인증서 발급 (백엔드·사용자). 토스 로그인을 붙이면 개인정보처리방침에 토스 항목 추가 |
| 4 공유 링크 | 🟡 | 토스 빌드는 `intoss://` 링크만 공유: `tossDeepLink` · `createTossShareLink`(SDK `Share.createLink`) · 기기 공유 창 · SDK 복사, 링크를 만드는 동안 스켈레톤과 실패 시 "링크 다시 만들기". 웹은 복사 + 카카오 그대로이고 SDK 청크도 들어가지 않는다 (2026-12-18) | 샌드박스 앱으로 확인: 공유 창과 메시지, 다른 폰에서 링크 열기, 진입 후 뒤로가기 종료, 공유 취소 시 오류 문구가 뜨는지, 클립보드 권한 (사용자). 토스 빌드에 `NEXT_PUBLIC_SITE_URL`(https 웹 주소) 넣기 (사용자) |
| 5 위치 대체 | ⬜ | | 위치 없이 전체 목록을 주는 백엔드 변경 가능 여부와 시기 (백엔드). 안 되면 계획서의 차선책 |
| 6 실행 환경 | 🟡 | 핀치 줌: 토스 빌드만 `maximum-scale=1, user-scalable=no`. 외부 링크: 토스 웹뷰에서 `Button` `external`이 SDK `Device.openURL`로 열고, 실패하거나 웹뷰가 아니면 새 창 링크. 웹 빌드는 그대로이고 SDK 청크도 들어가지 않는다 (2026-12-18) | 0단계 Origin 확인 뒤 `CORS_ORIGINS` (백엔드) · 브이월드 서비스 URL (사용자). 실기기 확인: 지도 밖 화면이 확대되지 않는지, Leaflet 두 손가락 확대, 길찾기가 카카오맵·브라우저로 열리는지 (사용자) |

검수 피드백의 일곱 항목(로그인, SSR, 공유 링크, 위치 권한, 약관, 핀치 줌, 실행 환경 설정)을 아래 순서로 처리한다.
제안받은 순서에서 약관만 앞으로 당겼다. 토스 로그인 콘솔 설정에 약관 URL이 먼저 필요하기 때문이다.

**0 기반 → 1 정적 export → 2 약관 → 3 토스 로그인 → 4 공유 링크 → 5 위치 대체 흐름 → 6 핀치 줌·외부 링크·실행 환경**

단계마다 브랜치를 따로 판다(`feat/toss-platform`, `feat/toss-static-export` 등).

웹(food-truck.cc)은 지금 구조를 그대로 둔다. 같은 코드베이스에 빌드 플래그 `NEXT_PUBLIC_PLATFORM=toss`를 두고,
토스 빌드일 때만 로그인 방식 · 공유 링크 형식 · 정적 export를 바꾼다.

## 먼저 정해야 할 것

코드보다 앞서는 결정 네 가지. 괄호 안은 추천이다.

1. **`product-rules.md`와 충돌하는 세 곳을 고칠지** (고치는 쪽 추천)
   - "사장님 — 카카오 또는 구글" → 토스 빌드는 토스 로그인.
   - "위치가 없으면 빈 목록과 안내(2026-12-12 결정)" → 검수 기준과 정면충돌이라 5단계에서 뒤집어야 한다.
   - "손님에게 설치를 요구하지 않는다" → 토스 공유 링크는 토스 앱이 있어야 열린다. 토스 빌드에서는 `intoss://` 링크만 공유하고,
     웹 링크가 필요한 사장님은 웹을 쓰는 것으로 두는 안을 추천한다.
2. **웹(카카오·구글) 계정과 토스 계정은 서로 다른 계정이 된다.** 웹에서 가게를 만든 사장님이 토스로 들어오면 빈 계정이다.
   계정 연결은 이번 범위에서 빼는 것을 추천한다.
3. **토스 로그인 동의 항목** (userKey만 받기 추천). 이름·이메일을 받으면 백엔드에 AES-256-GCM 복호화가 추가된다.
   닉네임이 비면 화면은 이미 "사장님"으로 부른다.
4. **위치 없이 전체 목록을 주는 백엔드 변경이 가능한지** (5단계). 안 되면 프론트만으로 하는 차선책이 있다.

`[미정] 슬러그 규칙`은 건드리지 않는다. 슬러그를 만들지 않고 받은 값을 인코딩해 넘기기만 한다.

## 실행 전에 필요한 정보

**시작(0·1단계)에 꼭 필요한 것**

1. **앱인토스 콘솔 등록 상태와 `appName`**: 설정 파일과 공유 링크에 그대로 들어간다.
2. **토스 샌드박스 앱이나 테스트 기기**: 0단계 확인 네 가지(딥링크 경로 전달, 뒤로가기, 브라우저에서의 SDK 동작, 실제 Origin)는 폰에서 직접 봐야 한다.
3. **웹(food-truck.cc) 배포를 계속 유지하는지**: 토스 공유 링크의 미리보기 이미지와 약관 URL이 웹 배포본에 기댄다.

**해당 단계 전까지 필요한 것**

| 단계 | 필요한 정보 |
|---|---|
| 2 약관 | 운영 주체 이름, 문의 연락처, 시행일 |
| 2 약관 | 백엔드 확인: 수집 항목, 손님 위치를 서버에 남기는지, 보유 기간, Railway 리전(해외면 국외 이전 동의 필요) |
| 3 로그인 | 백엔드 작업을 누가 하는지: 프론트 쪽에서 백엔드 레포도 고치는지(경로·권한), 담당자에게 넘길 명세만 쓰는지 |
| 3 로그인 | `POST /auth/social` 확장안에 대한 백엔드 합의, 사용자 삭제 때 지울 테이블(최신 ERD) |
| 3 로그인 | 콘솔 대표관리자 계정으로 토스 로그인 약관 동의와 mTLS 인증서 발급이 가능한지 |
| 3 로그인 | 결정 2(웹 계정과 토스 계정 분리)와 결정 3(동의 항목) |
| 4 공유 | 결정 1 중 공유 정책: 토스 빌드에서는 `intoss://` 링크만 공유해도 되는지 |
| 5 위치 | 결정 4: 위치 없이 전체 목록을 주는 백엔드 변경이 가능한지와 시기 |
| 6 환경 | 브이월드 키에 서비스 URL을 추가할 수 있는지, 백엔드 `CORS_ORIGINS`를 누가 고치는지 |

**전체에 걸친 것**

- **디자인**: 토스 로그인 화면, 약관 화면, "이 지역에서 찾기" 버튼은 피그마에 없다. 기존 토큰과 컴포넌트로 그려도 되는지.
- **검수 제출 목표일**: 백엔드 의존 단계(3·5)의 순서를 여기에 맞춘다.

## 0단계. 플랫폼 플래그와 SDK, 그리고 확인 실험

문서에 답이 없는 것이 네 가지 있어서, 본 작업 전에 빈 화면 하나로 확인한다.

**만들 파일**

- `src/lib/platform/index.ts`: `export const isToss = process.env.NEXT_PUBLIC_PLATFORM === "toss"`.
- `src/lib/platform/toss.ts`: `@apps-in-toss/web-framework`(현재 3.13.0)를 import하는 유일한 파일.
  다른 곳은 `isToss`일 때만 `await import("@/lib/platform/toss")`로 불러 웹 번들에 SDK가 들어가지 않게 한다.
- `apps-in-toss.config.ts`:

```ts
import { defineConfig } from "@apps-in-toss/web-framework/config";
export default defineConfig({
  appName: "<콘솔에 등록한 이름>",
  webBundleDir: "out",
  permissions: [
    { name: "geolocation", access: "access" },
    { name: "clipboard", access: "write" },
  ],
  navigationBar: { withBackButton: true, withHomeButton: true },
  webView: { bounces: false, pullToRefreshEnabled: false }, // /nearby에 자체 당겨서 새로고침이 있다
});
```

- `package.json`: `"build:toss": "NEXT_PUBLIC_PLATFORM=toss next build && ait build"`.
- 환경 변수 `NEXT_PUBLIC_PLATFORM`, `NEXT_PUBLIC_TOSS_APP_NAME`. `.env*`는 수정이 막혀 있어 사용자가 직접 넣는다.

**확인할 것 (샌드박스 앱 또는 콘솔 QR)**

- `intoss://{appName}/t?slug=abc`로 들어오면 웹뷰가 `/t?slug=abc`로 열리는지.
  이게 `t.html`인지 `t/index.html`인지에 따라 `trailingSlash`를 정한다.
- 내비게이션 바 뒤로가기가 브라우저 history를 따라가는지.
- 일반 브라우저에서 SDK 함수를 부르면 어떻게 되는지.
- `window.location.origin`의 실제 값.

**완료 기준**: `npm run build:toss`가 `.ait`를 만들고, 위 네 가지 답을 `docs/frontend.md`에 적는다.

**주의**

- 딥링크가 루트 `index.html`로만 떨어지면 `app/page.tsx`에서 경로를 읽어 `router.replace`하는 보정이 필요하다.
- SDK는 3.1.0 이상을 쓴다(3.0.x는 Origin이 달라 localStorage가 갈린다).

## 1단계. 정적 export

**`next.config.ts`** — 토스 빌드일 때만:

- `output: "export"`, `images: { unoptimized: true }`, `trailingSlash`(0단계 결과).
- `headers()` 제외. export에서 지원하지 않는다.
- `pageExtensions`: 토스 `["toss.tsx","toss.ts","tsx","ts"]`, 웹 `["web.tsx","web.ts","tsx","ts"]`.
- `distDir`는 토스 빌드에서 지정하지 않는다. export에서는 이 값이 산출 폴더를 바꾼다.

**파일 변경**

| 파일 | 변경 |
|---|---|
| `app/t/[slug]/page.tsx`, `opengraph-image.tsx` | `page.web.tsx`, `opengraph-image.web.tsx`로 이름 변경. 웹은 SSR과 카톡 미리보기를 그대로 유지하고, 토스 빌드에서는 라우트에서 빠진다 |
| `app/t/page.tsx` (신규, 양쪽 빌드) | `/t?slug=` 정적 껍데기. `<QueryProvider><Suspense fallback={<SharedTruckSkeleton/>}><SharedTruckBySlug/></Suspense></QueryProvider>` |
| `features/customer/share/SharedTruckBySlug.tsx` (신규, client) | `useSearchParams().get("slug")` → `useQuery(queryKeys.sharedTruck(slug))` → 기존 `SharedTruckScreen` |
| `features/customer/share/TruckNotFound.tsx` (신규) | `t/[slug]/not-found.tsx`의 내용을 빼서 양쪽이 같이 쓴다 |
| `lib/api/truck.ts` (신규) | `getTruckBySlug(slug, scenario)`. `nearby.ts`의 `getNearbyTruckDetail`을 옮기고 `customer.ts`의 `isCallableSlug`·`normalizeSlug`를 적용 |
| `app/login/page.tsx` | `await searchParams` 제거. `LoginScreen`이 `mockParam("mock")`으로 직접 읽는다. 웹의 `/login`도 정적으로 바뀐다 |
| `app/login/callback/page.tsx` | `page.web.tsx`로. 토스에는 콜백 화면이 필요 없다 |
| `lib/site.ts` | `shareSlugFrom(shareUrl)`, `truckPath(slug)` 추가(토스 `/t?slug=…`, 웹 `/t/…`). `HomeScreen.tsx:138`의 `slice("/t/".length)`와 `ShareCard`의 `previewPath`를 교체 |
| `robots.ts`, `icon.tsx`, `apple-icon.tsx` | 빌드가 요구하면 `export const dynamic = "force-static"` |

- `SharedTruckBySlug`의 네 상태: 로딩은 스켈레톤, 실패는 `LoadError`, slug 없음·404는 `TruckNotFound`, 성공은 `SharedTruckScreen`.
- 서버가 잠든 경우는 `retry: (n, e) => isUnreachableError(e) && n < 8`, `retryDelay: 2000`으로 받고,
  `failureCount > 0`이면 "평소보다 오래 걸리고 있어요"를 보인다. `WakingNotice`의 `router.refresh()`는 서버 렌더링 전용이라 여기서는 쓸 수 없다.
- Server Action은 코드에 없어서 옮길 것이 없다.

**완료 기준**

- `npm run build:toss` 통과, `out/`에 `t/[slug]`와 `login/callback`이 없음.
- `out/`을 정적 서버로 띄워 360px에서 `/t?slug=takoyaki-dalin` 표시, slug 없음은 "찾을 수 없어요", `?mock=error`는 에러와 다시 불러오기.
- 웹: `npm run build`, `npm run lint`, `npm run e2e` 통과(OG 메타 테스트 포함), 빌드 출력에서 `/login`이 정적(○).

**주의**

- `pageExtensions`가 App Router 특수 파일에 이 방식으로 듣는지는 설치된 문서에 명시가 없다.
  0단계에서 같이 확인하고, 안 되면 빌드 스크립트가 폴더를 잠시 빼는 방식으로 간다.
- `getNearbyTruckDetail`에는 지금 `..` 슬러그 방어가 없다. 주소에서 받은 값을 넣게 되므로 반드시 붙인다.
- 토스 빌드에 `NEXT_PUBLIC_API_BASE_URL`이 비면 목데이터가 그대로 출시된다. `build:toss`에서 비어 있으면 실패하게 막는다.
- `npm run typecheck`는 웹 기준으로 돈다. 토스 전용 파일에서는 `PageProps<…>`·`LayoutProps<…>`를 쓰지 않는다.
- `app/t/layout.tsx`를 만들지 않는다. 웹의 `/t/[slug]`까지 React Query를 내려받게 된다.

## 2단계. 약관·개인정보처리방침

**파일**

- `app/terms/page.tsx`, `app/privacy/page.tsx`(정적 서버 컴포넌트, 양쪽 빌드).
- `features/legal/LegalDocument.tsx` + `legal.module.css`(토큰만 사용).
- 내용은 `features/legal/terms.ts`, `privacy.ts`에 둔다.

```ts
type LegalDoc = { title: string; effectiveDate: string; sections: { heading: string; body: string[] }[] };
```

- 링크: 로그인 화면 버튼 아래 "시작하면 이용약관과 개인정보처리방침에 동의한 것으로 봐요", 시작 화면 하단.
- `e2e/layout-360.spec.ts`의 손님 경로에 두 주소 추가.

**완료 기준**: `https://food-truck.cc/terms`와 `/privacy`가 200, 360px에서 넘침 없음, 토스 빌드 `out/`에도 포함, 콘솔에 URL 등록.

**실제로 한 것 (계획과 달라진 점, 2026-12-17~18)**

- 위치정보법 대응으로 `/location-terms`(위치기반서비스 이용약관, `features/legal/locationTerms.ts`)를 더했다. 손님 주변 찾기와 사장님 "현재 위치"가 대상이다.
- 문서 타입에 `intro`와 목록 블록(`LegalBlock = string | { list }`)을 더했다(`features/legal/legal.ts`).
- 동의 안내: 로그인 버튼 아래 "시작하면 이용약관과 위치기반서비스 이용약관에 동의하고 개인정보처리방침을 확인한 것으로 봐요"(방침은 동의가 아니라 확인), 손님 위치 안내 화면 버튼 아래 "'내 위치로 찾기'를 누르면 위치기반서비스 이용약관에 동의한 것으로 봐요".
- 받지 못한 사실은 `pending("무엇")`으로 두고 화면에 "확인 필요"로 강조한다. `npm run build:toss`는 이것이 남으면 `ait build` 전에 멈춘다.
- 운영자 "김세중, 정예진", 개인정보·위치정보 책임자 정예진, 시행일 2026년 12월 18일(사용자 확정).

**주의**

- 본문 초안은 쓸 수 있지만 법적 검토는 사용자가 한다.
- 방침에 들어갈 사실을 백엔드에 확인해야 한다: 수집 항목, 손님 위치를 서버에 남기는지, 보유 기간.
- Railway 서버가 해외 리전이면 토스 콘솔에서 국외 이전 동의문이 필수다.

## 3단계. 토스 로그인

**프론트**

| 파일 | 변경 |
|---|---|
| `lib/api/types.ts` | `SocialProvider = "kakao" \| "google" \| "toss"` |
| `lib/auth/social.ts` | `PROVIDER_NAME.toss = "토스"`. 리다이렉트용은 `OAuthProvider = Exclude<SocialProvider, "toss">`로 분리(`CLIENT_ID`, `authorizeUrl`, `isProvider`) |
| `lib/auth/session.ts` | `parseAccount`가 `"toss"`를 받게 |
| `lib/platform/toss.ts` | `tossLogin()`: `appLogin()`을 감싸고 `errorCode`를 `"cancelled" \| "busy" \| "network" \| "failed"`로 정리 |
| `lib/api/auth.ts`, `lib/mock/auth.ts` | `tossSocialLogin(code, referrer)`. 목일 때는 SDK를 부르지 않는다 |
| `features/auth/TossLoginScreen.tsx` (신규) | "토스로 시작하기"(primary). `useMutation`: `tossLogin()` → API → `saveSession(result, "toss")` → `router.replace("/owner")` |
| `app/login/page.tsx` | `isToss ? <TossLoginScreen/> : <LoginScreen/>` |

- `appLogin()`은 `import { appLogin } from "@apps-in-toss/web-framework"`,
  반환값은 `{ authorizationCode: string; referrer: "DEFAULT" | "SANDBOX" }`.
- 오류 매핑: `LOGIN_NOT_COMPLETED`는 취소, `LOGIN_ALREADY_IN_PROGRESS`·`APP_BRIDGE_THROTTLED`는 busy,
  `LOGIN_NETWORK_ERROR`는 network, 나머지는 failed.
- 화면 상태: 대기, 확인 중(버튼 로딩), 취소("로그인을 취소했어요"), 실패(`role="alert"`와 다시 시도).

**API (백엔드와 합의 필요, 기존 엔드포인트 확장안)**

```
POST /api/v1/auth/social
{ "provider": "toss", "provider_token": "<authorizationCode>", "referrer": "DEFAULT" | "SANDBOX" }
200 { access_token, refresh_token, user: { id, nickname }, is_new_user }   // 기존과 같음
400 { error: { code: "INVALID_PROVIDER_TOKEN" } }   // 인가 코드 만료(10분)·재사용
```

**백엔드 (Railway)**

1. 콘솔 개발 > mTLS 인증서에서 `_public.crt`와 `_private.key`를 발급해 Railway 비밀 변수로 넣고 `https.Agent({ cert, key })`로 호출.
2. `POST https://apps-in-toss-api.toss.im/api-partner/v1/apps-in-toss/user/oauth2/generate-token` `{ authorizationCode, referrer }`
   → `GET …/oauth2/login-me`(Bearer) → `userKey`.
3. `provider="toss"`, `provider_user_id=String(userKey)`로 사용자를 찾거나 만들고 자체 JWT 발급.
4. 연결 끊기 콜백:

```
POST /api/v1/auth/toss/unlink        // 콘솔에서 POST 선택, Basic Auth 값 등록
Authorization: Basic <base64>         // 디코딩해 콘솔 등록 값과 비교, 다르면 401
{ "userKey": 443731103, "referrer": "UNLINK" | "WITHDRAWAL_TERMS" | "WITHDRAWAL_TOSS" }
200 {}                                // 없는 userKey여도 200
```

   세 referrer 모두 사용자, 트럭, 세션, 세션 메뉴, 메뉴, 자주 가는 장소, 리프레시 토큰을 한 트랜잭션으로 지운다.
5. `CORS_ORIGINS`에 토스 Origin 추가(6단계).

**완료 기준**

- 처음 누르면 약관 창이 뜨고 사장님 홈으로, 두 번째부터는 창 없이 바로.
- 약관 창을 닫으면 취소 문구가 보이고 버튼을 다시 누를 수 있음.
- 토스 앱 설정에서 연결을 끊으면 데이터가 지워지고, 다시 들어오면 401 → 로그인 화면 → 약관 창.
- `out/`에 `kauth.kakao.com`, `accounts.google.com` 문자열 없음.
- 웹: `e2e/owner-auth.spec.ts` 통과.

**주의**

- 화면에 들어오자마자 `appLogin()`을 부르지 않는다. 진입 즉시 로그인 시트는 검수 금지 항목이다.
- 인가 코드는 일회용이고 10분짜리다. 저장하지 않고 재시도도 하지 않는다(`retry: false`).
- 토스 서버는 실패도 HTTP 200으로 준다. `resultType`을 먼저 본다.
- `userKey`는 int64라 문자열이나 BIGINT로 저장한다.
- 우리가 직접 연결 끊기 API를 부른 경우에는 콜백이 오지 않는다.
- 콜백에 돌려줄 응답 형식과 재시도 정책은 문서에 없다. 빨리 200을 주고 여러 번 와도 같은 결과가 되게 만든다.
- 인증서와 Basic Auth 값은 프론트 코드에 넣지 않는다.

## 4단계. 공유 링크

**파일**

| 파일 | 변경 |
|---|---|
| `lib/site.ts` | `tossDeepLink(slug)`: `intoss://${APP_NAME}/t?slug=${encodeURIComponent(slug)}` |
| `lib/platform/toss.ts` | `createTossShareLink(slug)`: `getTossShareLink(tossDeepLink(slug), ogImageUrl)`. `tossShare(message)`: `share({ message })`. `tossCopy(text)`: `setClipboardText`. **구현(2026-12-18)**: 세 함수 모두 SDK 3.13.0에서 deprecated라 같은 네이티브 함수를 부르는 `Share.createLink({ path, ogImageUrl })` · `Share.sendMessage({ message })` · `Clipboard.setText(text)`를 썼다 |
| `features/customer/share/shareText.ts` | `shareMessage(truckName, link)`: `"${truckName} 오늘 위치 보기\n${link}"` |
| `features/owner/home/useShareLink.ts` | 인자를 `{ slug, truckName }`으로. 웹은 지금 그대로(복사 + 카카오). 토스는 `useQuery(queryKeys.tossShareLink(slug), { staleTime: Infinity })`로 링크를 만들고 `share()`·`copy()` 제공 |
| `ShareCard.tsx`, `OpenDoneSheet.tsx` | 토스: "공유하기" + "링크 복사하기". 카카오 버튼과 `lib/kakao/share.ts`를 불러오지 않는다. 링크를 만드는 동안 스켈레톤, 실패하면 다시 시도 |
| `HomeScreen.tsx` | slug와 가게 이름을 넘기고 미리보기는 `truckPath(slug)` |
| `lib/query/keys.ts` | `tossShareLink: (slug) => ["owner", "tossShareLink", slug]` |

- `ogImageUrl`은 웹 배포본의 `https://food-truck.cc/t/{slug}/opengraph-image`를 그대로 쓴다. https 절대 주소여야 한다.
- 들어오는 쪽은 1단계의 `/t?slug=`가 받는다. 딥링크로 들어온 첫 화면에서 뒤로가기는 미니앱 종료이고, 이것이 검수 기준이다.
  홈 버튼(`withHomeButton`)으로 시작 화면에 갈 수 있다.
- Vitest: `tossDeepLink`(한글 슬러그), `shareSlugFrom`, `truckPath`, `shareMessage`.

**완료 기준**

- "공유하기"를 누르면 기기 공유 창이 뜨고 메시지에 토스 링크가 들어 있음.
- 다른 폰에서 그 링크를 누르면 토스에서 해당 트럭 화면이 열림.
- 딥링크 진입 후 뒤로가기는 종료, 사장님 홈에서 미리보기로 갔다가 뒤로가기는 홈.
- 복사하면 "링크를 복사했어요".
- 웹: 기존 E2E 통과.

**주의**

- 출시 전에는 `intoss://`가 열리지 않는다. 진입 테스트는 `intoss-private://appsintoss?_deploymentId=…`로 하되,
  공유 코드는 항상 `intoss://`를 만든다.
- OG 이미지는 토스 앱 Android 5.240.0 / iOS 5.239.0 이상에서만 적용된다.
- 슬러그를 두 번 인코딩하지 않게 `shareSlugFrom`이 디코딩된 값을 돌려주도록 맞춘다.

## 5단계. 위치 없이도 쓸 수 있게 (웹·토스 공통)

**백엔드 요청 (CUSTOMER-1의 `lat`·`lng`를 선택으로)**

```
GET /api/v1/customer/food-trucks/nearby                      // 오늘 영업 중·준비 중 전체, 최대 50
GET /api/v1/customer/food-trucks/nearby?lat=&lng=&radius=    // 지금 그대로
200 { "food_trucks": [{ id, share_slug, name, status, location_label, open_time, close_time,
                        distance_m: number | null, latitude, longitude }] }
```

**프론트**

```ts
// lib/api/nearby.ts
export type NearbySearch =
  | { kind: "me"; center: LatLng }    // 내 위치
  | { kind: "map"; center: LatLng }   // "이 지역에서 찾기"
  | { kind: "all" };                  // 위치 없이 전체

// lib/platform/location.ts — NearbyScreen과 사장님 LocationScreen이 같이 쓴다
export type LocationPermission = "granted" | "denied" | "prompt" | "unknown";
export function locationPermission(): Promise<LocationPermission>;
export function currentPosition(opts: { precise: boolean }): Promise<LatLng>; // 실패: "denied" | "failed" | "unsupported"
```

| 파일 | 변경 |
|---|---|
| `lib/api/nearby.ts` | `getNearbyTrucks(search)`. `isNearbyTruck`이 `distance_m: null`을 허용 |
| `lib/query/keys.ts` | `nearbyTrucks(search)`. 좌표는 소수 4자리로 반올림 |
| `lib/map/MapView.tsx` | `onUserMove?: (center: LatLng) => void` (Leaflet `dragend`) |
| `NearbyMap.tsx` | 지도 위 "이 지역에서 찾기" 버튼. 마지막 검색 지점에서 300m 넘게 옮겼을 때만 표시 |
| `NearbyScreen.tsx` | 위치가 없으면 `{ kind: "all" }`로 바로 조회. `LOCATION_NEEDED_TEXT`와 `realApi && !position` 빈 상태 제거. 안내 문구는 "위치를 켜지 않아도 트럭은 볼 수 있어요. 거리만 빠져요"로 통일 |
| `lib/platform/toss.ts` | `getCurrentLocation({ accuracy: Accuracy.Balanced })`, `getCurrentLocation.getPermission()` |
| `docs/product-rules.md` | "위치" 절의 2026-12-12 결정 교체 |

- 토스 권한 값 매핑: `allowed`는 granted, `denied`·`osPermissionDenied`는 denied, `notDetermined`는 prompt.
- 지역 선택은 넣지 않는 쪽을 추천한다. 전체 목록과 지도 이동 검색으로 검수 기준은 충족되고, 트럭이 늘면 그때 추가한다.
- 백엔드 변경이 늦어지면 위치가 없을 때 서울시청 기준 반경 5km(API 최대)로 조회하고 지도 이동 검색을 붙인다.
  다만 트럭이 그 밖에 있으면 여전히 빈 화면이다.

**완료 기준**

- 권한을 거부해도 오늘 문 연 트럭 목록이 거리 없이 보이고, 시트와 길찾기가 동작.
- 지도를 옮기고 "이 지역에서 찾기"를 누르면 그 지점 기준으로 다시 조회.
- 지도가 안 떠도 목록은 보임.
- `e2e/nearby.spec.ts`의 "위치 없이 둘러보기" 테스트를 고치고 "거부해도 목록이 보인다" 추가.
- 버튼 표시 조건은 순수 함수로 빼서 Vitest.

**주의**

- 지도를 옮길 때마다 자동으로 조회하지 않는다. 손님 API는 IP당 1분 60회라 버튼을 눌렀을 때만 부른다.
- E2E는 브이월드 키가 비어 지도가 안 뜨므로 지도 이동은 E2E로 볼 수 없다.

## 6단계. 핀치 줌, 외부 링크, 실행 환경

- **핀치 줌**: `app/layout.tsx`의 `viewport`에 토스 빌드일 때만 `maximumScale: 1, userScalable: false`를 넣는다.
  웹은 접근성 때문에 확대를 남겨 둔다. Leaflet 지도의 확대 제스처는 따로 처리되지만 실기기에서 확인한다.
- **외부 링크**: `components/Button/Button.tsx`의 `external`이 토스에서는 `target="_blank"` 대신 SDK `openURL(href)`를 부르게 한다("카카오맵으로 길찾기").
- **Origin 등록**: `https://<appName>.apps.tossmini.com`(운영), `https://<appName>.private-apps.tossmini.com`(QR 테스트)을
  백엔드 `CORS_ORIGINS`와 브이월드 서비스 URL에 추가한다. 0단계에서 본 실제 값과 맞는지 확인하고 넣는다.
- **브이월드**: 키 하나에 서비스 URL을 여러 개 못 넣으면 토스용 키를 따로 발급해 토스 빌드의 `NEXT_PUBLIC_VWORLD_KEY`에만 넣는다.
- **문서**: `CLAUDE.md`(명령어 `build:toss`, 플랫폼 플래그), `docs/frontend.md`(라우팅 `/t`, 환경 변수 표, 로그인), `docs/testing.md`.

**완료 기준**: 토스 앱에서 지도 타일과 좌표→주소가 뜨고, API 호출에 CORS 오류가 없고, 지도 밖에서는 화면이 확대되지 않고, 길찾기가 외부에서 열린다.

## 이미 괜찮은 것 (검수 피드백 기준, 건드리지 않는다)

- 인트로: 시작 화면에 서비스 설명과 "사장님으로 시작하기 / 손님으로 둘러보기"가 있다.
- 테마: `color-scheme: light` 고정.
- 헤더: 자체 뒤로가기·헤더가 없어 앱인토스 내비게이션 바와 겹치지 않는다.
- 지도: iframe이 아니라 타일 방식이다.
- 권한 요청 타이밍: 진입하자마자 묻지 않는다.

## 문서에서 확인하지 못한 것

0단계에서 직접 확인하거나 채널톡으로 문의해야 한다.

- `intoss://` 경로와 쿼리가 웹 URL로 전달되는 방식, 없는 경로 요청 시의 응답.
- 내비게이션 바 뒤로가기와 브라우저 history의 관계.
- 일반 브라우저에서 SDK를 불렀을 때의 동작.
- 연결 끊기 콜백의 기대 응답과 재시도 정책.
- 콘솔에서 약관 URL을 넣는 정확한 메뉴 위치.
- `ait build`가 Next의 `out/`을 그대로 받는지. 문서 예시는 Vite뿐이다.

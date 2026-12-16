# 테스트

테스트는 두 층이다. **CI는 없다** — GitHub Actions는 일부러 뺐다(PR #10, 2026-12-10). 둘 다 로컬에서 돌리고, 통과한 뒤에 /pr-merge 한다.

| 층 | 도구 | 무엇을 보나 | 파일 | 명령 |
|---|---|---|---|---|
| 단위 | Vitest | 순수 함수 — 시각 계산, 거리, 오픈 조건, 백엔드 응답 변환, API 주소·본문 | `src/**/*.test.ts` (확인하는 파일 옆) | `npm test` |
| E2E | Playwright | 실제 브라우저로 화면을 누르며 흐름을 본다 | `e2e/*.spec.ts` | `npm run e2e` |

## E2E (Playwright) — 2026-12-12

### 돌리기

```bash
npx playwright install chromium   # 처음 한 번. 브라우저(약 130MB)를 받는다
npm run e2e                       # 빌드 → 서버 → 테스트 → 서버 종료. 첫 실행 1~2분
npm run e2e:ui                    # 화면을 보며 한 테스트씩 돌린다(디버깅)
npm run e2e:report                # 마지막 실행 보고서. 실패한 테스트의 화면 사진 · trace가 있다

npx playwright test e2e/owner-day.spec.ts      # 파일 하나만
npx playwright test -g "마감한다"               # 이름으로 골라서
```

실패하면 `test-results/<테스트>/`에 화면 사진과 `trace.zip`이 남는다. `npx playwright show-trace <trace.zip>`으로 한 단계씩 되감아 본다.

> **이 로그는 정상이다 — 실패가 아니다.** 돌리는 중에 아래가 찍힌다.
>
> ```
> [WebServer] ⨯ Error [ApiError]: 서버에 연결하지 못했어요
> [WebServer]   code: 'INTERNAL_SERVER_ERROR',
> ```
>
> `customer-share.spec.ts`의 "서버 오류면 …" 테스트가 `/t/takoyaki-dalin?mock=error`로 **일부러** 서버 오류를 낸다(`src/lib/mock/mockFetch.ts`).
> 공유 페이지는 서버에서 그리므로 `app/t/[slug]/error.web.tsx`가 받아 에러 화면을 보이고, 테스트는 그 화면을 확인해 통과한다.
> Next.js 프로덕션 서버는 화면이 처리한 오류도 stderr에 남겨서 이 줄이 나온다. 결과는 마지막 줄의 `passed` · `failed`로 본다.
> 서버 로그를 통째로 끄지(`webServer.stderr: "ignore"`) 않는다 — 진짜 서버 오류까지 가려진다.

### 어떻게 도는가

`playwright.config.ts`가 서버를 직접 띄운다.

- **목데이터로 빌드한 프로덕션 서버(포트 3100)에 붙는다.** Next.js 문서가 권하는 대로 개발 서버가 아니라 빌드본을 친다.
  `NEXT_PUBLIC_API_BASE_URL` · `API_BASE_URL`을 비워서 실제 백엔드와 실제 계정을 건드리지 않는다. 그래서 `.env.local` 없이도 돈다
- **빌드는 `.next-e2e`에 따로 한다**(`next.config.ts`의 `distDir`). 평소의 `.next`, 켜 둔 개발 서버(3000)와 부딪히지 않는다
- `NEXT_PUBLIC_MOCK_SCENARIOS=on`으로 빌드해서 `?mock=error` · `?session=open` · `?truck=none` · `?at=hongdae`가 듣는다(`src/lib/mock/scenario.ts`)
- 지도 · 카카오 공유 · 로그인 키는 비워 둔다. 외부 서비스를 부르지 않고, 지도는 늘 "불러오지 못했어요"다 — 목록만으로 쓸 수 있는지를 본다
- 화면 폭은 **360px**(`mobile-360` 프로젝트). CLAUDE.md 완료 기준의 가장 좁은 폭이다
- 로컬에서는 3100에 이미 떠 있는 서버를 다시 쓴다. **앱 코드를 고친 뒤에는 그 서버를 끄고** 돌려야 새 빌드로 본다. 3100에 아무것도 없으면 늘 새로 빌드한다

> `.env.local`에 값이 있어도 E2E는 위 값으로 돈다. Next.js는 이미 있는 환경 변수를 `.env` 파일로 덮지 않는다.

### 목데이터의 성질 — 테스트를 쓸 때 알아 둘 것

- 목데이터는 **브라우저 메모리**에 있다(`src/lib/mock/`). 테스트마다 새 페이지라 늘 같은 데이터로 시작한다
- **`page.goto`로 새로 열면 그때까지 바꾼 목데이터가 처음으로 돌아간다.** 흐름을 이어서 볼 때(위치 정하고 → 홈에서 확인)는
  하단 탭 · 버튼으로 옮겨 다닌다. `owner-day.spec.ts`가 그렇게 쓴다
- 로그인은 localStorage라 `page.goto` 뒤에도 남는다. `loginAsOwner(page)`(`e2e/helpers.ts`)로 들어간다
- 상태를 바로 만들고 싶으면 주소 끝의 시험용 값을 쓴다. 예: 영업 중인 홈은 `/owner?session=open`

### 지금 있는 테스트

| 파일 | 보는 것 |
|---|---|
| `customer-share.spec.ts` | 공유 링크 `/t/:slug` — 이름 · 상태 · 위치 · 메뉴, 품절 표시, OG 메타 태그, 없는 슬러그, 서버 오류 |
| `nearby.spec.ts` | `/nearby` — 권한 안내를 먼저 보임, 위치 허용 시 가까운 순 · 거리, 트럭 시트, 위치 없이 둘러보기, 빈 상태 |
| `owner-auth.spec.ts` | 로그인 안 하면 로그인으로, 로그인 유지, 로그아웃, 401이면 로그인으로, 트럭 없으면 가게 등록 |
| `owner-day.spec.ts` | **사장님의 하루** — 위치 → 영업시간 → 어제 메뉴 불러오기 · 품절 → 오픈 → 공유 링크. 확인을 거친 마감 |
| `owner-menu.spec.ts` | 메뉴 직접 추가 · 그만두기, 불러오기 실패 화면 |
| `layout-360.spec.ts` | 주요 화면 11곳이 360px에서 가로로 넘치지 않는가 |

### 쓰는 규칙

- **사용자가 보는 것으로 찾는다.** `getByRole(…, { name })` · `getByText`를 쓰고 CSS 클래스(`.UoEiNq_title`처럼 빌드마다 바뀐다)로 찾지 않는다.
  역할로 못 찾는 요소가 있으면 그 화면의 접근성(라벨 · 역할)부터 고친다
- 같은 글자가 둘이면 범위를 좁힌다 — `getByRole("dialog").getByRole("button", …)`, `exact: true`.
  Next.js의 경로 안내(`#__next-route-announcer__`)가 화면 제목을 한 번 더 갖고 있어 `getByText(제목)`은 둘이 된다. 제목은 `getByRole("heading")`으로 찾는다
- `waitForTimeout`으로 기다리지 않는다. `expect(…).toBeVisible()`처럼 기다려 주는 단정을 쓴다
- 테스트 이름은 **사용자가 겪는 일**로 쓴다("영업 중이면 확인을 거쳐 마감한다"). 규칙 문서에 근거가 있으면 이름 끝에 적는다(`(product-rules.md 품절)`)
- 새 화면을 만들면 `layout-360.spec.ts`의 목록에 주소를 더한다

### E2E로 보지 않는 것

- **실제 백엔드 연동** — 요청 주소 · 메서드 · 본문은 단위 테스트(`src/lib/api/*.test.ts`)가 본다. 실제 서버와의 확인은 배포본에서 손으로 한다
- **실제 카카오 · 구글 로그인** — 실제 계정이 필요하다. 목 로그인으로 흐름만 본다
- **지도 그림** — 브이월드 인증키와 등록 도메인이 필요하다
- **카카오톡 공유 창 · 클립보드 · 웹뷰 고유 동작(뒤로가기 · 안전영역)** — 기기에서 확인한다
- 글자 잘림 · 색 같은 모양 — 화면을 보고 확인한다(`/dev/components` · `/dev/shortcuts`)

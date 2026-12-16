# CLAUDE.md - 푸드 트럭 앱 (프론트엔드)

## 1. 프로젝트 개요

사장님들과 손님들을 위한 푸드 트럭 이용 앱이다.

- 사장님: 오늘의 위치·영업시간·메뉴를 등록하고 공유 링크를 뿌린다.
- 손님: 공유 링크(`/t/:slug`)나 주변 지도(`/nearby`)로 트럭을 찾는다. 로그인 없이 쓴다.
- React 웹을 네이티브 웹뷰로 감싼 앱. 공유 링크 페이지는 일반 브라우저에서도 그대로 동작해야 한다.
- 팀: 디자인 + 프론트엔드 1명, 백엔드 별도(EC2 Node + Express, `/api/v1`).

## 2. 기술 스택

- Framework : Next.js + App Router

- Language : Typescript

- Styling: TailwindCSS

- Caching & Data Fetching : TanStackQuery

- State Management : Zustand

- Deploy : Cloudflare

> 2026-12-10 기준 `package.json`에는 TailwindCSS·Zustand가 아직 없다. 지금 스타일은 CSS Modules + `src/styles/tokens.css`다.
> 도입하는 작업이 아니면 새 코드에 Tailwind 클래스나 Zustand 스토어를 섞지 마라.

## 3. 명령어

```
npm run dev         # 로컬 개발 서버 (/dev/* 화면은 여기서만 열린다)
npm run build       # 프로덕션 빌드 (scripts/build.mjs — Cloudflare 빌드 서버에서는 OpenNext 빌드)
npm run start       # 빌드 결과 실행
npm run lint        # ESLint. 작업 완료 보고 전에 반드시 통과시킨다
npm run typecheck   # 타입 검사만 (next typegen + tsc, 빌드 없이)
npm test            # 순수 함수 테스트(Vitest). 시각 계산·거리·오픈 조건 등을 고쳤으면 실행한다
npm run e2e         # E2E(Playwright). 목데이터 빌드를 360px 브라우저로 누르며 흐름을 본다. 화면·흐름을 고쳤으면 실행한다
npm run cf:check    # Cloudflare 배포 점검 — OpenNext 빌드 후 업로드 없이 wrangler 설정·번들만 확인
npm run build:toss  # 앱인토스 미니앱 빌드 — 정적 export(out/) 후 ait build. 백엔드 주소가 없으면 멈춘다(목데이터 시험은 TOSS_ALLOW_MOCK=1)
```

- Cloudflare 배포는 Workers Builds(깃 연동)가 한다. 설정은 `wrangler.jsonc` · `open-next.config.ts` · `scripts/build.mjs`.
  main은 `wrangler deploy`, 그 밖 브랜치·PR은 `wrangler preview`(미리보기)로 올라간다. 미리보기는 `wrangler.jsonc`의 `previews` 블록이 필요하다.
  Worker 이름 `food-truck-on-frontend`와 `WORKER_SELF_REFERENCE` 바인딩의 service는 반드시 같아야 한다.
- `@opennextjs/cloudflare`는 Next `16.4.5` 이상(또는 15.5.29 이상 16 미만)만 지원한다. Next를 올리거나 내릴 때 확인한다.

## 4. 스킬

- /commit — 바뀐 내용을 논리 단위로 나눠 컨벤션에 맞게 커밋한다. main이면 브랜치부터 판다 (`.claude/skills/commit`)

- /pr-merge — 작업 브랜치를 push → PR 생성 → main으로 머지 → 로컬 main 최신화 (`.claude/skills/pr-merge`)

- /log — 오늘 작업을 `docs/devlog/YYYY-MM-DD.md` 개발일지로 남긴다 (`.claude/commands/log.md`)

- /retro — 여러 날을 묶어 계획대로 갔는지 판정하고 다음 계획을 고치는 회고를 `docs/retro/YYYY-MM-DD-<종류>.md`로 남긴다. 종류는 `week` `mid` `final` (`.claude/commands/retro.md`)

커밋 메시지 형식: `<type>: <무엇을> — <왜>` (예: `fix: 길찾기 도착지를 위치만으로 — 트럭 이름과 끝의 '앞'을 뺐다`)
type은 `feat` `fix` `refactor` `docs` `chore` `style` `test` 중 하나.

## 5. 훅

설정은 `.claude/settings.json`, 스크립트는 `.claude/hooks/`에 있다.

| 시점 | 스크립트 | 하는 일 |
|---|---|---|
| 파일 수정 전 | `guard-edit-main.mjs` | main 브랜치에서 레포 파일(코드·문서·설정 모두)을 고치려 하면 막고 브랜치부터 파라고 알린다. `.gitignore` 대상과 레포 밖 파일은 통과 (7번 규칙) |
| Bash 실행 전 | `guard-main.mjs` | main 브랜치에서의 `git commit`, main으로의 `git push`, `--force` push를 막는다 (7번 규칙) |
| 파일 수정 후 | `lint-on-edit.mjs` | 고친 `src/` 파일 하나에 ESLint를 돌려 오류를 되돌려 준다. CSS·TSX에 hex 색이 새로 박혔으면 토큰을 쓰라고 알린다 |

- `.env*` 파일은 `permissions.deny`로 수정·작성을 막아 두었다. 키는 사용자가 직접 넣는다.
- 개인 설정은 `.claude/settings.local.json`에 둔다 (git에 올라가지 않는다).

## 6. 레퍼런스 문서

- 디자인 시스템 : /docs/design-system.md

- 디자인 및 화면 구조 : /docs/design.md

- 프론트엔드 스택 구조 : /docs/frontend.md

- 제품 구현 규칙 : /docs/product-rules.md

- 테스트(Vitest · Playwright) : /docs/testing.md

작업이 닿는 문서는 코드를 쓰기 전에 먼저 읽는다. 여기 없는 관례를 임의로 만들지 마라.
규칙과 충돌하는 코드를 발견하면 코드를 고쳐라. 규칙을 따라 새 예외를 만들지 마라.

## 7. 강제 규칙

- 반드시 변경사항이 생기면 branch를 파고, 머지할 때는 main으로.
  - 기능 구현만이 아니다. **코드·문서·설정·하네스(`.claude/`) 등 커밋될 파일을 하나라도 고치기 전에** 브랜치부터 판다.
  - main에서는 파일을 고치지도, 커밋·push하지도 않는다. 훅이 막는다.
  - 브랜치 이름: `<type>/<짧은-영문-설명>` (예: `feat/nearby-filter`, `fix/login-flash`, `docs/branch-rule`)
  - main으로는 /pr-merge로 PR을 거쳐 머지한다.
- `docs/product-rules.md`에 `[미정]`으로 표시된 항목은 구현하지 마라. 그 부분에 닿는 작업이면 멈추고 무엇을 정해야 하는지 알려라.
- 색·간격·글자 크기는 `src/styles/tokens.css`의 토큰만 쓴다. hex·px를 직접 쓰지 않는다 (예외: 카카오 규정색).
- 데이터를 불러오는 화면은 로딩·에러·빈 상태·성공 네 상태를 모두 만든다. 데이터 불러오기에 `useEffect` + `useState`를 쓰지 않는다.
- 완료 보고 전: `npm run lint` 통과, 360px 폭에서 깨지지 않음 (`docs/frontend.md` 완료 기준).
- client secret 등 비밀값을 프론트 코드에 넣지 않는다.

<!-- 아래 블록은 `next dev`가 관리한다. AGENTS.md가 없으면 이 파일에 다시 써 넣으므로 지우지 마라. -->
<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

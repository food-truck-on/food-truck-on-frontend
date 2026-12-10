---
name: commit
description: 작업 트리의 변경을 논리 단위로 나눠 프로젝트 커밋 컨벤션(`<type>: <무엇을> — <왜>`)으로 커밋한다. main이면 작업 브랜치부터 판다(코드·문서·설정 모두). 사용자가 /commit 하거나 "커밋해줘"라고 할 때 쓴다.
argument-hint: "[브랜치 이름 또는 커밋 의도 메모, 생략 가능]"
allowed-tools: Bash(git *), Bash(npm run lint), Read, Grep, Glob
---

# /commit — 커밋

## 1단계 — 상태 파악

```
git status --short
git branch --show-current
git diff --stat
git diff            # 내용 확인. 길면 파일별로 나눠 본다
git log --oneline -10   # 최근 메시지 톤 확인
```

변경이 없으면 "커밋할 변경이 없다"고 한 줄 말하고 끝낸다.

## 2단계 — 브랜치 확인 (CLAUDE.md 7번 강제 규칙)

현재 브랜치가 `main`이면 **커밋 전에 작업 브랜치를 판다.** 문서·설정만 바뀌었어도 같다. main에서의 커밋은 훅(`guard-main.mjs`)이 막는다.

> 원래는 파일을 고치기 **전에** 브랜치가 있어야 한다(`guard-edit-main.mjs`가 main에서의 수정을 막는다). 여기서 main을 만났다면 훅 밖(셸·에디터)에서 고친 변경이다.

- 이름: `<type>/<짧은-영문-설명>` — 예: `feat/nearby-filter`, `fix/login-flash`, `docs/harness`
- 인자로 브랜치 이름을 받았으면 그걸 쓴다.
- `git switch -c <이름>` — 작업 트리 변경은 그대로 따라온다.

이미 작업 브랜치에 있으면 그대로 쓴다.

## 3단계 — 검사

`src/`가 바뀌었으면 `npm run lint`를 돌린다. 실패하면 **커밋하지 말고** 오류를 고치거나 사용자에게 보고한다.

## 4단계 — 나눠서 커밋

변경을 **하나의 이유로 설명되는 묶음**으로 나눈다. 기능·수정·문서·설정이 섞여 있으면 따로 커밋한다.

- `git add <파일…>`로 파일을 지정해서 올린다. `git add -A` / `git add .`는 쓰지 않는다.
- `.env*`, `status.md`, `docs/backend-message-*.md`, 개인 설정(`.claude/settings.local.json`)은 올리지 않는다.
- 커밋 메시지는 HEREDOC으로 넘긴다.

### 메시지 형식

```
<type>: <무엇을 바꿨나> — <왜 / 그래서 무엇이 좋아졌나>

(필요하면 본문: 판단 근거, 영향 범위. 한 줄에 한 사실)
```

- type: `feat` 새 기능 · `fix` 버그/디자인 수정 · `refactor` 동작 같은 구조 변경 · `docs` 문서 · `chore` 설정·도구 · `style` 포맷 · `test` 테스트
- 한국어, 기록체("~했다"/명사형). "수정", "wip"처럼 내용 없는 메시지 금지.
- 요약은 사용자가 보는 결과로 쓴다. 파일 이름 나열이 아니라 "무엇이 어떻게 달라졌나".
- 좋은 예 (이 레포의 실제 커밋):
  - `fix: 길찾기 도착지를 위치만으로 — 트럭 이름과 끝의 '앞'을 뺐다`
  - `refactor: 데이터 불러오기를 useEffect에서 React Query로 — 화면끼리 캐시를 나눠 써서 탭을 오가도 다시 불러오지 않는다`

## 5단계 — 보고

```
git log --oneline <base>..HEAD
```

만든 커밋 목록과 브랜치 이름만 보여준다.

## 하지 말 것

- push하지 않는다. push·PR·머지는 /pr-merge가 한다.
- `--amend`, `--no-verify`, 히스토리 재작성 금지. 사용자가 명시적으로 시킬 때만.

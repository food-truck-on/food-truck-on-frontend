---
name: pr-merge
description: 현재 기능 브랜치를 push하고 main 대상 PR을 만든 뒤 머지하고, 로컬 main을 최신으로 맞춘다. 사용자가 /pr-merge 하거나 "PR 올리고 머지해줘"라고 할 때 쓴다.
argument-hint: "[--no-merge: PR만 만들고 머지는 하지 않음]"
allowed-tools: Bash(git *), Bash(gh *), Bash(npm run lint), Bash(npm run build), Bash(npm run typecheck), Bash(npm test), Read, Grep, Glob
---

# /pr-merge — PR 만들고 main으로 머지

CLAUDE.md 7번: 기능은 브랜치에서 만들고, **main에는 PR을 거쳐서만** 들어간다.
원격: `origin` = `food-truck-on/food-truck-on-frontend`, 기본 브랜치 `main`.

## 1단계 — 전제 확인

```
git branch --show-current
git status --short
git fetch origin
git log --oneline origin/main..HEAD
```

- 현재 브랜치가 `main`이면 **멈춘다.** "기능 브랜치에서 실행하라"고 알린다.
- 커밋 안 된 변경이 있으면 멈추고 /commit을 먼저 하라고 알린다.
- `origin/main..HEAD`에 커밋이 없으면 올릴 게 없다고 알리고 끝낸다.
- main이 앞서 있으면(`git log --oneline HEAD..origin/main`에 커밋이 있으면) `git merge origin/main`으로 먼저 맞춘다. 충돌이 나면 멈추고 충돌 파일을 보고한다.

## 2단계 — 검사

```
npm run lint
npm run typecheck
npm test
```

하나라도 실패하면 PR을 만들지 않고 오류를 보고한다.

## 3단계 — push와 PR

```
git push -u origin <브랜치>
gh pr view --json url,state 2>/dev/null   # 이미 PR이 있으면 새로 만들지 않는다
```

PR이 없으면 만든다. 제목은 커밋 컨벤션과 같은 형식(`<type>: <무엇을> — <왜>`), 커밋이 하나면 그 메시지를 그대로 쓴다.

```
gh pr create --base main --head <브랜치> --title "<제목>" --body "$(cat <<'EOF'
## 요약
- 무엇을 왜 바꿨는지 1~3줄

## 변경
- 사용자가 보는 결과 기준으로

## 확인
- [x] npm run lint
- [x] npm run typecheck
- [x] npm test
- [ ] 360px 폭 확인 (화면 변경이 있을 때)

EOF
)"
```

- 본문에 `docs/product-rules.md`의 `[미정]` 항목을 건드렸는지 확인해 적는다. 건드렸다면 머지하지 말고 멈춘다.
- 인자가 `--no-merge`면 PR URL을 보고하고 여기서 끝낸다.

## 4단계 — 머지

```
gh pr checks --watch  # 체크가 끝날 때까지 기다린 뒤 결과를 본다
gh pr merge --merge --delete-branch
```

- **필수 체크:** GitHub Actions `check`(lint·typecheck·test·build). 실패하면 멈추고 보고한다.
- **강제하지 않는 체크:** Cloudflare `Workers Builds`. 배포 설정이 아직 정해지지 않아 실패해도 머지한다.
  보고할 때 "Cloudflare 빌드 실패(강제 아님)"라고 한 줄만 적는다.
- 그 밖의 체크(Vercel 등)가 실패하면 멈추고 사용자에게 머지 여부를 묻는다.

- 머지 방식은 **merge commit**(`--merge`). 이 레포는 `Merge branch '...'` 히스토리를 남겨 왔다.
- 리뷰 필수 등 보호 규칙으로 머지가 거부되면 억지로 우회(`--admin`)하지 말고 PR URL과 이유를 보고한다.

## 5단계 — 로컬 정리

```
git switch main
git pull --ff-only origin main
git branch -d <브랜치>   # --delete-branch가 로컬을 못 지웠을 때만
```

## 6단계 — 보고

PR URL, 머지된 커밋 수, 현재 브랜치(main)를 세 줄 이내로 알린다.

## 하지 말 것

- main에 직접 push하지 않는다 (훅이 막는다).
- force push, `--admin` 머지, 브랜치 보호 우회 금지.

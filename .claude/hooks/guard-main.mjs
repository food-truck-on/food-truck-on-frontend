// PreToolUse(Bash) — CLAUDE.md 7번 규칙: 기능 구현은 브랜치에서, main에는 PR로만 들어간다.
// main에서의 git commit, main으로의 git push, force push를 막는다. 막을 때는 exit 2 + stderr로 이유를 돌려준다.
import { execSync } from "node:child_process";

let input = "";
for await (const chunk of process.stdin) input += chunk;

let command = "";
let cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
try {
  const data = JSON.parse(input);
  command = data?.tool_input?.command ?? "";
  if (data?.cwd) cwd = data.cwd;
} catch {
  process.exit(0);
}

if (!/\bgit\b/.test(command)) process.exit(0);

function currentBranch() {
  try {
    return execSync("git rev-parse --abbrev-ref HEAD", { cwd, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "";
  }
}

function block(reason) {
  process.stderr.write(`[guard-main] ${reason}\n`);
  process.exit(2);
}

const branch = currentBranch();
const createsBranch = /\bgit\s+(checkout\s+-b|switch\s+(-c|--create))\b/.test(command);
const onMain = branch === "main" && !createsBranch;

if (/\bgit\s+commit\b/.test(command) && onMain) {
  block(
    "main 브랜치에 직접 커밋할 수 없다. `git switch -c <type>/<설명>`으로 기능 브랜치를 먼저 판 뒤 커밋하라. (CLAUDE.md 7번)",
  );
}

// push 검사는 `git push`가 든 조각만 본다 — 같은 줄의 `gh pr create --base main`이 걸리지 않게
const pushSegments = command
  .split(/&&|\|\||;|\||\n/)
  .map((s) => s.trim())
  .filter((s) => /^git\s+push\b/.test(s));

for (const seg of pushSegments) {
  if (/(\s--force\b|\s-f\b|\s--force-with-lease\b)/.test(seg)) {
    block("force push는 막혀 있다. 꼭 필요하면 사용자에게 직접 하도록 요청하라.");
  }
  const pushTargetsMain = /(\s|:)main(\s|$)/.test(seg);
  // 브랜치를 적지 않은 push(`git push`, `git push -u origin`)는 현재 브랜치를 올린다
  const barePush = /^git\s+push((\s+-\S+)*)(\s+origin)?((\s+-\S+)*)\s*$/.test(seg);
  if (pushTargetsMain || (onMain && barePush)) {
    block("main으로 직접 push할 수 없다. 기능 브랜치를 push하고 /pr-merge로 PR을 거쳐 머지하라. (CLAUDE.md 7번)");
  }
}

process.exit(0);

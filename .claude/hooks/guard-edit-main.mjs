// PreToolUse(Edit|Write|MultiEdit|NotebookEdit) — CLAUDE.md 7번: 변경이 생기면 반드시 브랜치부터 판다.
// 코드·문서·설정 구분 없이, main 브랜치에서 레포 안의 추적 대상 파일을 고치려 하면 막는다.
// 레포 밖 파일(메모리·임시 폴더)과 .gitignore 대상(status.md 등 개인 파일)은 통과시킨다.
//
// **브랜치는 고치려는 파일이 든 작업 폴더에서 읽는다(2026-12-16).**
// 전에는 레포 루트(CLAUDE_PROJECT_DIR)의 브랜치를 봤다. 그러면 루트가 main인 동안
// `.claude/worktrees/` 아래 작업 폴더(git worktree)는 다른 브랜치에 있어도 전부 막혔다.
// 작업 폴더마다 브랜치가 따로라서, 파일이 속한 작업 폴더의 브랜치를 봐야 한다.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

let input = "";
for await (const chunk of process.stdin) input += chunk;

let filePath = "";
try {
  const data = JSON.parse(input);
  filePath = data?.tool_input?.file_path ?? data?.tool_input?.notebook_path ?? "";
} catch {
  process.exit(0);
}
if (!filePath) process.exit(0);

const projectRoot = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const target = path.resolve(filePath);
const relToProject = path.relative(projectRoot, target);
if (!relToProject || relToProject.startsWith("..") || path.isAbsolute(relToProject)) {
  process.exit(0); // 레포 밖
}

// 새로 만드는 파일이면 아직 폴더가 없을 수 있다. 있는 폴더까지 올라가서 git을 부른다
let dir = path.dirname(target);
while (!existsSync(dir) && dir !== path.dirname(dir)) dir = path.dirname(dir);

function git(args) {
  return execFileSync("git", args, { cwd: dir, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
}

let branch = "";
let worktreeRoot = "";
try {
  branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
  worktreeRoot = git(["rev-parse", "--show-toplevel"]);
} catch {
  process.exit(0); // git 저장소가 아니면 검사하지 않는다
}
if (branch !== "main") process.exit(0);

try {
  // 그 작업 폴더 기준 경로로 무시 대상인지 본다
  git(["check-ignore", "-q", path.relative(worktreeRoot, target).split(path.sep).join("/")]);
  process.exit(0); // 무시 대상 파일 — exit 0이면 ignore됨
} catch {
  /* 추적 대상 — 아래에서 막는다 */
}

process.stderr.write(
  "[guard-edit-main] main 브랜치에서는 파일을 고칠 수 없다(코드·문서·설정 모두). " +
    "먼저 `git switch -c <type>/<짧은-영문-설명>`으로 브랜치를 판 뒤 다시 수정하라. " +
    "예: docs/…, feat/…, fix/…, chore/… (CLAUDE.md 7번)\n",
);
process.exit(2);

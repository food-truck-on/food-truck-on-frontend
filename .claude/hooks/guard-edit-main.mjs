// PreToolUse(Edit|Write|MultiEdit|NotebookEdit) — CLAUDE.md 7번: 변경이 생기면 반드시 브랜치부터 판다.
// 코드·문서·설정 구분 없이, main 브랜치에서 레포 안의 추적 대상 파일을 고치려 하면 막는다.
// 레포 밖 파일(메모리·임시 폴더)과 .gitignore 대상(status.md 등 개인 파일)은 통과시킨다.
import { execFileSync } from "node:child_process";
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

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const rel = path.relative(root, path.resolve(filePath));
if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) process.exit(0); // 레포 밖

function git(args) {
  return execFileSync("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
}

let branch = "";
try {
  branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
} catch {
  process.exit(0); // git 저장소가 아니면 검사하지 않는다
}
if (branch !== "main") process.exit(0);

try {
  git(["check-ignore", "-q", rel.split(path.sep).join("/")]);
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

// PostToolUse(Edit|Write) — 고친 src/ 파일 하나에 ESLint를 돌린다.
// 오류가 있으면 exit 2로 결과를 Claude에게 돌려줘 바로 고치게 한다(수정 자체는 이미 반영된 뒤다).
// CSS·TS(X)에 hex 색이 코드로 박혀 있으면 토큰을 쓰라고 함께 돌려준다. 주석 속 hex와 카카오 규정색은 뺀다.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

let input = "";
for await (const chunk of process.stdin) input += chunk;

let filePath = "";
try {
  filePath = JSON.parse(input)?.tool_input?.file_path ?? "";
} catch {
  process.exit(0);
}
if (!filePath) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const rel = path.relative(root, path.resolve(filePath)).split(path.sep).join("/");
if (rel.startsWith("..") || !rel.startsWith("src/")) process.exit(0);

const problems = [];

// 1) ESLint
if (/\.(ts|tsx|js|jsx|mjs)$/.test(rel)) {
  try {
    // npx를 거치지 않고 eslint를 직접 부른다 — npx 탐색만으로 수십 초가 걸렸다
    const eslintBin = path.join(root, "node_modules", "eslint", "bin", "eslint.js");
    execFileSync(process.execPath, [eslintBin, "--cache", "--cache-location", "node_modules/.cache/eslint/", rel], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (err) {
    const out = `${err.stdout ?? ""}${err.stderr ?? ""}`.trim();
    if (out) problems.push(`ESLint가 ${rel}에서 문제를 찾았다:\n${out}`);
  }
}

// 2) 하드코딩된 hex 색 — tokens 파일과 주석·카카오 규정색은 제외
const tokenFiles = ["src/styles/tokens.css", "src/lib/og/tokens.ts"];
if (/\.(css|tsx|ts)$/.test(rel) && !tokenFiles.includes(rel)) {
  let text = "";
  try {
    text = readFileSync(path.join(root, rel), "utf8");
  } catch {
    /* 지워진 파일 */
  }
  const hits = text
    .split(/\r?\n/)
    .map((line, i) => ({ line, no: i + 1 }))
    .filter(({ line }) => !/^\s*(\*|\/\/|\/\*)/.test(line)) // 주석 줄
    .filter(({ line }) => !/카카오/.test(line)) // 카카오 규정색 예외
    .filter(({ line }) => {
      const code = line.replace(/\/\*.*?\*\//g, "").replace(/\s\/\/.*$/, ""); // 줄 끝 주석 제거
      return /#[0-9a-fA-F]{3,8}\b/.test(code);
    });
  if (hits.length) {
    problems.push(
      `${rel}에 hex 색이 직접 쓰였다. src/styles/tokens.css의 토큰(var(--...))으로 바꿔라 (CLAUDE.md 7번):\n` +
        hits.map(({ no, line }) => `  ${no}: ${line.trim()}`).join("\n"),
    );
  }
}

if (problems.length) {
  process.stderr.write(problems.join("\n\n") + "\n");
  process.exit(2);
}
process.exit(0);

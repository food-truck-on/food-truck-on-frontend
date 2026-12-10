// src/styles/tokens.css → src/lib/og/tokens.generated.ts (2026-12-10)
//
// 미리보기 이미지·앱 아이콘(next/og)은 CSS 변수를 못 읽어서 tokens.css의 값을 직접 꺼내 쓴다(lib/og/tokens.ts).
// 전에는 실행 중에 readFileSync로 읽었는데, Cloudflare Worker에는 src/ 파일이 없어 화면 대부분이 500으로 죽었다.
// 그래서 빌드 전에 CSS를 문자열로 떠서 TS 모듈로 만든다. 색 정의는 여전히 tokens.css 한 곳이다.
//
// predev · prebuild · pretypecheck · pretest에서 저절로 돈다. 결과 파일은 git에 올리지 않는다.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(root, "src/styles/tokens.css"), "utf8");

const out = `// 자동 생성 — 고치지 마라. 원본은 src/styles/tokens.css, 생성은 scripts/gen-og-tokens.mjs
export const tokensCss = ${JSON.stringify(css)};
`;

writeFileSync(join(root, "src/lib/og/tokens.generated.ts"), out);

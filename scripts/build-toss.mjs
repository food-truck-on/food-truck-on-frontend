// `npm run build:toss` — 앱인토스 미니앱 빌드. (2026-12-16)
//
// 1. NEXT_PUBLIC_PLATFORM=toss로 next build → 정적 파일 `out/` (next.config.ts의 output: "export")
// 2. ait build → `out/`을 앱인토스 번들(.ait)로 묶는다(apps-in-toss.config.ts의 webBundleDir)
//
// **백엔드 주소(NEXT_PUBLIC_API_BASE_URL)가 비어 있으면 멈춘다.** 비어 있으면 화면이 목데이터로 돌고,
// 그 빌드가 그대로 검수·출시되면 손님이 가짜 트럭을 본다. 로컬에서 목데이터로 시험할 때만
// TOSS_ALLOW_MOCK=1을 함께 준다. 그때는 `ait build`를 건너뛴다(시험용 번들을 만들지 않는다).
//
// 값은 .env.local 등에서도 읽는다(Next가 빌드할 때 읽는 것과 같은 파일들).
import { spawnSync } from "node:child_process";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd(), false);

const env = { ...process.env, NEXT_PUBLIC_PLATFORM: "toss" };
const allowMock = process.env.TOSS_ALLOW_MOCK === "1";

if (!env.NEXT_PUBLIC_API_BASE_URL && !allowMock) {
  console.error(
    "[build:toss] NEXT_PUBLIC_API_BASE_URL이 비어 있어 멈춘다. 이대로면 목데이터가 든 번들이 나간다.\n" +
      "            로컬에서 목데이터로 시험하려면 TOSS_ALLOW_MOCK=1 npm run build:toss",
  );
  process.exit(1);
}

function run(command) {
  console.log(`[build:toss] ${command}`);
  const result = spawnSync(command, { stdio: "inherit", shell: true, env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("npx next build");

if (allowMock) {
  console.log("[build:toss] TOSS_ALLOW_MOCK=1 — 목데이터 시험 빌드라 ait build를 건너뛴다. 결과는 out/");
} else {
  run("npx ait build");
}

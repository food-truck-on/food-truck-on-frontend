// `npm run build` — 어디서 빌드하느냐에 따라 만드는 것이 다르다. (2026-12-10)
//
// - Cloudflare Workers Builds(WORKERS_CI=1): OpenNext 빌드. next build 결과를 Worker로 묶어 .open-next/를 만든다.
//   대시보드의 Build command가 `npm run build`라서, 여기서 갈라야 이어지는 `wrangler deploy` · `wrangler preview`가
//   올릴 .open-next/worker.js가 생긴다.
// - 그 밖(Vercel · 로컬): 평소의 next build.
//
// OpenNext는 안에서 next build를 다시 부른다. 그 명령은 open-next.config.ts의 buildCommand(`npx next build`)라서
// 이 스크립트로 되돌아오지 않는다.
import { spawnSync } from "node:child_process";

const onCloudflare = process.env.WORKERS_CI === "1";
const command = onCloudflare ? "npx opennextjs-cloudflare build" : "npx next build";

console.log(`[build] ${onCloudflare ? "Cloudflare Workers Builds" : "next"} → ${command}`);
const result = spawnSync(command, { stdio: "inherit", shell: true });
process.exit(result.status ?? 1);

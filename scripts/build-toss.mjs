// `npm run build:toss` — 앱인토스 미니앱 빌드. (2026-12-16)
//
// 1. NEXT_PUBLIC_PLATFORM=toss로 next build → 정적 파일 `out/` (next.config.ts의 output: "export")
// 2. ait build → `out/`을 앱인토스 번들(.ait)로 묶는다(apps-in-toss.config.ts의 webBundleDir)
//    그 전에 약관 · 개인정보처리방침에 "확인 필요"가 남았는지 본다(남았으면 멈춘다)
//
// **백엔드 주소(NEXT_PUBLIC_API_BASE_URL)가 비어 있으면 멈춘다.** 비어 있으면 화면이 목데이터로 돌고,
// 그 빌드가 그대로 검수·출시되면 손님이 가짜 트럭을 본다. 로컬에서 목데이터로 시험할 때만
// TOSS_ALLOW_MOCK=1을 함께 준다. 그때는 `ait build`를 건너뛴다(시험용 번들을 만들지 않는다).
//
// 값은 .env.local 등에서도 읽는다(Next가 빌드할 때 읽는 것과 같은 파일들).
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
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

/*
 * 토스 공유 링크의 미리보기 이미지는 웹 배포본(NEXT_PUBLIC_SITE_URL)의 /t/{slug}/opengraph-image다(2026-12-18, 4단계).
 * https 주소가 아니면 이미지 없이 링크만 만든다(lib/site.ts shareOgImageUrl). 공유는 되니 멈추지는 않고 알린다.
 */
if (!env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")) {
  console.warn(
    "[build:toss] NEXT_PUBLIC_SITE_URL이 https 웹 주소가 아니라 토스 공유 링크에 미리보기 이미지가 붙지 않는다. 예: https://food-truck.cc",
  );
}

function run(command) {
  console.log(`[build:toss] ${command}`);
  const result = spawnSync(command, { stdio: "inherit", shell: true, env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

/*
 * E2E가 남긴 웹 빌드 타입(.next-e2e/types)을 지운다(2026-12-17).
 * tsconfig.json이 그 폴더도 검사하는데(Next가 E2E 빌드 때 자동으로 넣는다), 웹 빌드 타입에는 토스 빌드에 없는
 * 라우트(/login/callback 등)가 들어 있어 `npm run e2e` 뒤에 이 빌드를 돌리면 타입 검사가 실패했다.
 * 빌드 산출물이라 지워도 되고, E2E가 돌 때 다시 만든다.
 */
rmSync(".next-e2e/types", { recursive: true, force: true });

run("npx next build");

/*
 * 약관 · 개인정보처리방침에 "확인 필요"가 남았으면 멈춘다(2026-12-17, 앱인토스 2단계).
 * 아직 받지 못한 사실(운영자 이름 · 연락처 · 백엔드 확인 사항)을 features/legal/legal.ts에 `pending(...)`으로 두는데,
 * 그대로 검수에 나가면 빈칸이 든 약관이 나간다. 표시 글자는 legal.ts의 PENDING_LABEL과 같다.
 */
const LEGAL_PAGES = ["out/terms/index.html", "out/privacy/index.html", "out/location-terms/index.html"];
const PENDING_MARK = "확인 필요:";
const unfinished = LEGAL_PAGES.filter((page) => {
  try {
    return readFileSync(page, "utf8").includes(PENDING_MARK);
  } catch {
    return true; // 페이지가 없으면 그것도 미완성이다
  }
});
if (unfinished.length > 0) {
  const message = `[build:toss] 약관에 "확인 필요"가 남아 있다(또는 페이지가 없다): ${unfinished.join(", ")} — features/legal/legal.ts를 채운다`;
  if (!allowMock) {
    console.error(message);
    process.exit(1);
  }
  console.warn(`${message} (목데이터 시험 빌드라 계속한다)`);
}

if (allowMock) {
  console.log("[build:toss] TOSS_ALLOW_MOCK=1 — 목데이터 시험 빌드라 ait build를 건너뛴다. 결과는 out/");
} else {
  run("npx ait build");
}

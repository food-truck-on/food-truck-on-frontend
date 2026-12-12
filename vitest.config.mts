import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/*
 * 테스트 설정(2026-12-01). `npm test`로 돌린다.
 *
 * 화면이 아니라 **순수 함수**만 확인한다 — 시각 계산(lib/time), 거리(lib/geo), 길찾기 목적지 이름,
 * 오픈 조건, 자주 가는 장소의 순서, 백엔드 응답을 화면 모양으로 바꾸는 곳.
 * 브라우저가 필요 없어서 node 환경으로 충분하다. 화면 흐름은 E2E(Playwright, e2e/)가 본다 — docs/testing.md.
 *
 * 테스트 파일은 확인하는 파일 옆에 둔다(`time.ts` ↔ `time.test.ts`).
 * `src/app/` 아래에는 두지 않는다 — 그 폴더의 파일 이름은 주소가 된다.
 */
export default defineConfig({
  resolve: {
    // tsconfig.json의 "@/*" → "./src/*"와 같다
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});

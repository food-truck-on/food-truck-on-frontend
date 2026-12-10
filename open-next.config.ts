// OpenNext(Cloudflare) 설정. 캐시 저장소(R2 등)는 아직 쓰지 않는다 — 기본값.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = {
  ...defineCloudflareConfig({}),
  // 기본값은 `npm run build`인데, 그 스크립트(scripts/build.mjs)가 Cloudflare에서는 다시 OpenNext를 부른다.
  // 무한 반복을 막으려고 next build를 직접 부른다.
  buildCommand: "npx next build",
};

export default config;

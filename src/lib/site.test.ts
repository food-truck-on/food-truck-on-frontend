import { afterEach, describe, expect, it, vi } from "vitest";

/*
 * 공유 링크 주소(2026-12-18, 앱인토스 4단계).
 * isToss · tossAppName · siteUrl은 모듈을 불러올 때 환경 변수로 정해진다. 그래서 빌드마다 환경 변수를 바꾸고 새로 불러온다.
 */
async function loadSite(env: Record<string, string> = {}) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import("./site");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("shareSlugFrom — 백엔드 share_url에서 슬러그만 뗀다", () => {
  it("마지막 경로 조각을 돌려준다", async () => {
    const { shareSlugFrom } = await loadSite();
    expect(shareSlugFrom("https://오늘어디서팔아요.kr/takoyaki-dalin")).toBe("takoyaki-dalin");
    expect(shareSlugFrom("https://food-truck.cc/t/takoyaki-dalin/")).toBe("takoyaki-dalin");
  });

  it("감싼 한글 슬러그는 풀어서 돌려준다 — 주소에 넣을 때 두 번 감싸지 않게", async () => {
    const { shareSlugFrom } = await loadSite();
    const encoded = `https://food-truck.cc/${encodeURIComponent("타코야끼-달인-3fa9c1")}`;
    expect(shareSlugFrom(encoded)).toBe("타코야끼-달인-3fa9c1");
  });
});

describe("truckPath — 이 빌드 안에서 트럭 한 대를 여는 경로", () => {
  it("웹은 /t/:slug", async () => {
    const { truckPath } = await loadSite({ NEXT_PUBLIC_PLATFORM: "" });
    expect(truckPath("takoyaki-dalin")).toBe("/t/takoyaki-dalin");
    expect(truckPath("타코야끼-달인")).toBe(`/t/${encodeURIComponent("타코야끼-달인")}`);
  });

  it("앱인토스는 정적 페이지 /t?slug=", async () => {
    const { truckPath } = await loadSite({ NEXT_PUBLIC_PLATFORM: "toss" });
    expect(truckPath("takoyaki-dalin")).toBe("/t?slug=takoyaki-dalin");
    expect(truckPath("타코야끼-달인")).toBe(`/t?slug=${encodeURIComponent("타코야끼-달인")}`);
  });
});

describe("tossDeepLink — 토스 앱 안에서 트럭을 여는 딥링크", () => {
  it("intoss://{앱 이름}/t?slug= 이고 기본 앱 이름은 foodtruck-on", async () => {
    const { tossDeepLink } = await loadSite({ NEXT_PUBLIC_TOSS_APP_NAME: "" });
    expect(tossDeepLink("takoyaki-dalin")).toBe("intoss://foodtruck-on/t?slug=takoyaki-dalin");
  });

  it("한글 슬러그를 한 번만 감싸고, 받는 쪽에서 풀면 원래 글자다", async () => {
    const { tossDeepLink } = await loadSite({ NEXT_PUBLIC_TOSS_APP_NAME: "" });
    const link = tossDeepLink("타코야끼-달인-3fa9c1");
    expect(link).toBe(`intoss://foodtruck-on/t?slug=${encodeURIComponent("타코야끼-달인-3fa9c1")}`);
    expect(link).not.toContain("%25"); // 두 번 감싸면 %가 %25로 바뀐다
    expect(new URLSearchParams(link.split("?")[1]).get("slug")).toBe("타코야끼-달인-3fa9c1");
  });

  it("주소에 특별한 뜻이 있는 글자(&, #)도 슬러그 안에 갇힌다", async () => {
    const { tossDeepLink } = await loadSite();
    const link = tossDeepLink("a&b#c");
    expect(new URLSearchParams(link.split("?")[1]).get("slug")).toBe("a&b#c");
  });

  it("콘솔에 등록한 앱 이름을 쓴다", async () => {
    const { tossDeepLink } = await loadSite({ NEXT_PUBLIC_TOSS_APP_NAME: "my-truck" });
    expect(tossDeepLink("takoyaki-dalin")).toBe("intoss://my-truck/t?slug=takoyaki-dalin");
  });
});

describe("shareOgImageUrl — 토스 공유 링크의 미리보기 이미지", () => {
  it("웹 배포본의 미리보기 이미지를 https 절대 주소로 준다", async () => {
    const { shareOgImageUrl } = await loadSite({ NEXT_PUBLIC_SITE_URL: "https://food-truck.cc" });
    expect(shareOgImageUrl("takoyaki-dalin")).toBe(
      "https://food-truck.cc/t/takoyaki-dalin/opengraph-image",
    );
  });

  it("주소가 https가 아니면(로컬) 이미지를 붙이지 않는다", async () => {
    const { shareOgImageUrl } = await loadSite({
      NEXT_PUBLIC_SITE_URL: "",
      VERCEL_PROJECT_PRODUCTION_URL: "",
    });
    expect(shareOgImageUrl("takoyaki-dalin")).toBeUndefined();
  });
});

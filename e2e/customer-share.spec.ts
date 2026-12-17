import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

/*
 * 공유 링크 페이지 /t/:slug — 손님이 카카오톡으로 받은 링크를 여는 첫 화면. 로그인 없이 본다.
 * 서버에서 그린다(목데이터 빌드라 목 트럭 `takoyaki-dalin`으로 답한다).
 */

test.describe("공유 링크 페이지", () => {
  test("트럭 이름 · 영업 상태 · 위치 · 메뉴가 보인다", async ({ page }) => {
    await page.goto("/t/takoyaki-dalin");

    await expect(page.getByRole("heading", { name: "타코야끼 달인" })).toBeVisible();
    await expect(page.getByText("영업 중").first()).toBeVisible();
    await expect(page.getByText("홍대입구역 3번 출구 앞")).toBeVisible();
    await expect(page.getByText("오후 4시 ~ 오후 9시")).toBeVisible();

    await expect(page.getByText("타코야끼 8알")).toBeVisible();
    await expect(page.getByText("5,000원")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("품절 메뉴는 숨기지 않고 '품절'을 붙여 보인다 (product-rules.md 품절)", async ({ page }) => {
    await page.goto("/t/takoyaki-dalin");

    const soldOut = page.getByRole("listitem").filter({ hasText: "치즈 타코야끼" }).filter({ hasNotText: "매콤" });
    await expect(soldOut).toBeVisible();
    await expect(soldOut.getByText("품절")).toBeVisible();
  });

  test("카카오톡 미리보기용 메타 태그가 <head>에 있다", async ({ page }) => {
    await page.goto("/t/takoyaki-dalin");

    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /타코야끼 달인/);
    const ogImage = page.locator('meta[property="og:image"]');
    await expect(ogImage).toHaveAttribute("content", /\/t\/takoyaki-dalin\/opengraph-image/);

    // 태그만 있고 이미지가 안 나오면 미리보기 카드가 깨진다. 주소를 실제로 불러 PNG가 오는지 본다
    const imageUrl = new URL((await ogImage.getAttribute("content")) ?? "");
    const image = await page.request.get(imageUrl.pathname);
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toContain("image/png");
  });

  test("웹에서는 화면 확대를 막지 않고, 길찾기는 새 창 링크다 (frontend.md 앱인토스 6단계)", async ({ page }) => {
    await page.goto("/t/takoyaki-dalin");

    // 핀치 줌 막기와 SDK openURL은 토스 빌드에만 있다. 웹 빌드에 섞이면 저시력 사용자가 확대할 수 없다
    const viewport = page.locator('meta[name="viewport"]');
    await expect(viewport).toHaveAttribute("content", /width=device-width/);
    await expect(viewport).not.toHaveAttribute("content", /user-scalable|maximum-scale/);

    const directions = page.getByRole("link", { name: /길찾기/ });
    await expect(directions).toHaveAttribute("target", "_blank");
    await expect(directions).toHaveAttribute("href", /^https:\/\/map\.kakao\.com\/link\/to\//);
  });

  test("없는 슬러그면 '찾을 수 없어요'와 다음 행동을 안내한다", async ({ page }) => {
    await page.goto("/t/no-such-truck");

    await expect(page.getByText("이 링크로는 트럭을 찾을 수 없어요")).toBeVisible();
    await expect(page.getByText(/링크를 다시 받아/)).toBeVisible();
  });

  test("서버 오류면 에러 화면과 '다시 불러오기'를 보인다", async ({ page }) => {
    await page.goto("/t/takoyaki-dalin?mock=error");

    await expect(page.getByText("트럭 정보를 불러오지 못했어요")).toBeVisible();
    await expect(page.getByRole("button", { name: "다시 불러오기" })).toBeVisible();
  });
});

/*
 * 정적 공유 페이지 /t?slug= — 앱인토스 빌드의 공유 페이지(서버 렌더링 없이 브라우저가 트럭을 부른다, 2026-12-16).
 * 웹 빌드에도 같은 페이지가 있어서 여기서 함께 본다. 화면은 /t/:slug와 같은 SharedTruckScreen이다.
 */
test.describe("정적 공유 페이지 /t?slug=", () => {
  test("트럭 이름 · 위치 · 메뉴가 보인다", async ({ page }) => {
    await page.goto("/t?slug=takoyaki-dalin");

    await expect(page.getByRole("heading", { name: "타코야끼 달인" })).toBeVisible();
    await expect(page.getByText("홍대입구역 3번 출구 앞")).toBeVisible();
    await expect(page.getByText("타코야끼 8알")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("슬러그가 없거나 없는 트럭이면 '찾을 수 없어요'를 보인다", async ({ page }) => {
    await page.goto("/t");
    await expect(page.getByText("이 링크로는 트럭을 찾을 수 없어요")).toBeVisible();

    await page.goto("/t?slug=no-such-truck");
    await expect(page.getByText("이 링크로는 트럭을 찾을 수 없어요")).toBeVisible();
  });

  test("서버 오류면 에러 화면과 '다시 불러오기'를 보인다", async ({ page }) => {
    await page.goto("/t?slug=takoyaki-dalin&mock=error");

    await expect(page.getByText("트럭 정보를 불러오지 못했어요")).toBeVisible();
    await expect(page.getByRole("button", { name: "다시 불러오기" })).toBeVisible();
  });

  test("서버가 답하지 않으면 에러 대신 기다리는 화면을 보인다", async ({ page }) => {
    await page.goto("/t?slug=takoyaki-dalin&mock=unreachable");

    await expect(page.getByText(/평소보다 오래 걸리고 있어요/)).toBeVisible();
  });
});

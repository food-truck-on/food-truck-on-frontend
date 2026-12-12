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
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/t\/takoyaki-dalin\/opengraph-image/);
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

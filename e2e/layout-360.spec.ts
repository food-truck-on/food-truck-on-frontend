import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, loginAsOwner } from "./helpers";

/*
 * 360px 폭에서 가로로 넘치는 화면이 없는가(CLAUDE.md 완료 기준).
 * 눈으로 보던 것을 기계로 본다. 글자가 잘리는지 같은 모양 문제는 여전히 눈으로 확인한다.
 */

const CUSTOMER_PAGES = ["/", "/login", "/t/takoyaki-dalin", "/t/no-such-truck", "/t?slug=takoyaki-dalin", "/nearby", "/nearby?at=hongdae", "/terms", "/privacy", "/location-terms"];
const OWNER_PAGES = ["/owner", "/owner?session=open", "/owner?session=closed", "/owner/location", "/owner/menu"];

for (const path of CUSTOMER_PAGES) {
  test(`손님 ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("main").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
}

test.describe("사장님", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsOwner(page);
  });

  for (const path of OWNER_PAGES) {
    test(`사장님 ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("main").first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  }
});

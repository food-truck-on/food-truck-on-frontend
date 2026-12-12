import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

/*
 * 주변 트럭 /nearby. 목데이터 빌드라 목 트럭 네 대가 홍대입구역 둘레에 있다(src/lib/mock/nearbyTrucks.ts).
 * 지도는 E2E에서 인증키를 비워 두어 늘 "불러오지 못했어요"다 — 목록만으로 쓸 수 있어야 한다.
 */

/** 홍대입구역 3번 출구 근처. 목 트럭 '타코야끼 달인'이 90m 거리에 있다 */
const HONGDAE = { latitude: 37.5571, longitude: 126.9245 };

test.describe("주변 트럭", () => {
  test("처음 오면 권한 창을 바로 띄우지 않고 이유부터 보인다 (product-rules.md 위치)", async ({ page }) => {
    await page.goto("/nearby");

    await expect(page.getByText("내 주변 푸드트럭을 찾아볼게요")).toBeVisible();
    await expect(page.getByRole("button", { name: "내 위치로 찾기" })).toBeVisible();
    await expect(page.getByRole("button", { name: "위치 없이 둘러보기" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test.describe("위치를 허용하면", () => {
    test.use({ geolocation: HONGDAE, permissions: ["geolocation"] });

    test("가까운 순으로 거리와 함께 보인다", async ({ page }) => {
      await page.goto("/nearby");
      // 이미 허용한 손님은 묻지 않고 바로 찾는다
      await expect(page.getByText("가까운 순")).toBeVisible();

      const rows = page.getByRole("list").filter({ hasText: "타코야끼 달인" }).getByRole("listitem");
      await expect(rows.first()).toContainText("타코야끼 달인");
      await expect(rows.first()).toContainText(/\d+m/);
      await expectNoHorizontalOverflow(page);
    });

    test("트럭을 누르면 시트에 메뉴가 뜬다", async ({ page }) => {
      await page.goto("/nearby");
      await page.getByRole("button", { name: /타코야끼 달인/ }).first().click();

      const sheet = page.getByRole("dialog");
      await expect(sheet.getByText("오늘의 메뉴")).toBeVisible();
      await expect(sheet.getByText("타코야끼 12알")).toBeVisible();
      await expect(sheet.getByRole("link", { name: /길찾기/ })).toBeVisible();
    });
  });

  test("'위치 없이 둘러보기'면 거리 없이 영업 중인 곳부터 보인다 (목데이터)", async ({ page }) => {
    await page.goto("/nearby");
    await page.getByRole("button", { name: "위치 없이 둘러보기" }).click();

    await expect(page.getByText("위치 없이 보고 있어요", { exact: false })).toBeVisible();
    await expect(page.getByText("영업 중인 곳부터")).toBeVisible();
    await expect(page.getByText("연남 붕어빵")).toBeVisible();
  });

  test("주변에 트럭이 없으면 빈 상태와 '다시 찾기'를 보인다", async ({ page }) => {
    await page.goto("/nearby?at=hongdae&mock=empty");

    await expect(page.getByText("근처에 문을 연 트럭이 아직 없어요")).toBeVisible();
    await expect(page.getByRole("button", { name: "다시 찾기", exact: true })).toBeVisible();
  });
});

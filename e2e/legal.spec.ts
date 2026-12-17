import { expect, test } from "@playwright/test";

/*
 * 이용약관 · 개인정보처리방침(2026-12-17, 앱인토스 2단계). 검수에서 두 주소가 404면 반려된다.
 * 시작 화면과 로그인 화면에서 찾아 들어갈 수 있어야 한다.
 */

test("시작 화면에서 이용약관과 개인정보처리방침으로 갈 수 있다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "약관" }).getByRole("link", { name: "이용약관" }).click();
  await expect(page).toHaveURL(/\/terms\/?$/);
  await expect(page.getByRole("heading", { level: 1, name: "이용약관" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "제1조 (목적)" })).toBeVisible();

  await page.goto("/");
  await page.getByRole("navigation", { name: "약관" }).getByRole("link", { name: "개인정보처리방침" }).click();
  await expect(page).toHaveURL(/\/privacy\/?$/);
  await expect(page.getByRole("heading", { level: 1, name: "개인정보처리방침" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "1. 처리하는 개인정보와 목적" })).toBeVisible();
});

test("로그인 화면 버튼 아래에 약관 안내와 링크가 있다", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText("시작하면 이용약관에 동의하고 개인정보처리방침을 확인한 것으로 봐요")).toBeVisible();
  await page.getByRole("link", { name: "개인정보처리방침" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "개인정보처리방침" })).toBeVisible();
});

test("두 주소가 200으로 열린다", async ({ request }) => {
  for (const path of ["/terms", "/privacy"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
  }
});

import { expect, test } from "@playwright/test";

/*
 * 이용약관 · 개인정보처리방침 · 위치기반서비스 이용약관(2026-12-17~18, 앱인토스 2단계). 검수에서 주소가 404면 반려된다.
 * 시작 화면 · 로그인 화면 · 손님 위치 안내 화면에서 찾아 들어갈 수 있어야 한다.
 */

const DOCS = [
  { link: "이용약관", path: "/terms", firstHeading: "제1조 (목적)" },
  { link: "개인정보처리방침", path: "/privacy", firstHeading: "1. 처리하는 개인정보와 목적" },
  { link: "위치기반서비스 이용약관", path: "/location-terms", firstHeading: "제1조 (목적)" },
];

for (const doc of DOCS) {
  test(`시작 화면의 '${doc.link}' 링크가 열린다`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "약관" }).getByRole("link", { name: doc.link, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${doc.path}/?$`));
    await expect(page.getByRole("heading", { level: 1, name: doc.link })).toBeVisible();
    await expect(page.getByRole("heading", { name: doc.firstHeading })).toBeVisible();
  });
}

test("로그인 화면 버튼 아래에 약관 안내와 링크가 있다", async ({ page }) => {
  await page.goto("/login");
  await expect(
    page.getByText("시작하면 이용약관과 위치기반서비스 이용약관에 동의하고 개인정보처리방침을 확인한 것으로 봐요"),
  ).toBeVisible();
  await page.getByRole("link", { name: "개인정보처리방침" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "개인정보처리방침" })).toBeVisible();
});

test("손님 위치 안내 화면에 위치기반서비스 이용약관 동의 안내가 있다 (위치정보법)", async ({ page }) => {
  await page.goto("/nearby");
  await expect(page.getByText("'내 위치로 찾기'를 누르면 위치기반서비스 이용약관에 동의한 것으로 봐요")).toBeVisible();
  await page.getByRole("link", { name: "위치기반서비스 이용약관" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "위치기반서비스 이용약관" })).toBeVisible();
});

test("세 주소가 200으로 열린다", async ({ request }) => {
  for (const { path } of DOCS) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
  }
});

import { expect, test } from "@playwright/test";
import { loginAsOwner } from "./helpers";

/*
 * 메뉴 정하기 /owner/menu — 데이터를 불러오는 화면의 네 상태(로딩 · 에러 · 빈 상태 · 성공) 중
 * 에러 · 빈 상태와 메뉴 추가를 본다. 성공 흐름은 owner-day.spec.ts에 있다.
 */

test.beforeEach(async ({ page }) => {
  await loginAsOwner(page);
});

test("메뉴를 직접 추가하면 목록 끝에 붙고 '이 메뉴로 정하기'를 누를 수 있다", async ({ page }) => {
  await page.getByRole("link", { name: "메뉴 정하기" }).last().click();
  await expect(page.getByText("오늘 팔 메뉴가 아직 없어요")).toBeVisible();
  // 메뉴가 없으면 마무리 버튼을 누를 수 없다
  await expect(page.getByRole("button", { name: "이 메뉴로 정하기" })).toBeDisabled();

  await page.getByRole("button", { name: "메뉴 추가하기" }).click();
  await page.getByRole("textbox", { name: "메뉴 이름" }).fill("어묵꼬치");
  await page.getByRole("textbox", { name: "가격 (원)" }).fill("3000");
  await page.getByRole("button", { name: "추가하기", exact: true }).click();

  await expect(page.getByText("메뉴를 추가했어요")).toBeVisible();
  const list = page.getByRole("list", { name: "메뉴 목록" });
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list).toContainText("어묵꼬치");
  await expect(list).toContainText("3,000원");
  await expect(page.getByRole("button", { name: "이 메뉴로 정하기" })).toBeEnabled();
});

test("'그만두기'를 누르면 입력 카드가 닫히고 아무것도 추가되지 않는다", async ({ page }) => {
  await page.getByRole("link", { name: "메뉴 정하기" }).last().click();
  await page.getByRole("button", { name: "메뉴 추가하기" }).click();
  await page.getByRole("textbox", { name: "메뉴 이름" }).fill("어묵꼬치");
  await page.getByRole("button", { name: "그만두기" }).click();

  await expect(page.getByRole("textbox", { name: "메뉴 이름" })).toHaveCount(0);
  await expect(page.getByText("오늘 팔 메뉴가 아직 없어요")).toBeVisible();
});

test("불러오기에 실패하면 에러 화면과 '다시 불러오기'를 보인다", async ({ page }) => {
  await page.goto("/owner/menu?mock=error");

  await expect(page.getByRole("heading", { name: "메뉴를 불러오지 못했어요" })).toBeVisible();
  await expect(page.getByRole("button", { name: "다시 불러오기" })).toBeVisible();
});

import { expect, test } from "@playwright/test";
import { loginAsOwner } from "./helpers";

/*
 * 사장님 로그인과 진입. 목데이터 빌드라 로그인 버튼은 시험용 로그인이다 — 카카오·구글로 가지 않는다.
 * 실제 카카오·구글 로그인은 E2E로 확인하지 않는다(실제 계정이 필요하다. docs/testing.md).
 */

test.describe("사장님 로그인", () => {
  test("로그인하지 않고 /owner에 오면 로그인 화면으로 보낸다", async ({ page }) => {
    await page.goto("/owner");

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: "사장님 로그인" })).toBeVisible();
    await expect(page.getByText("지금은 시험용 로그인이에요")).toBeVisible();
  });

  test("로그인하면 사장님 홈이 뜨고 새로고침해도 유지된다", async ({ page }) => {
    await loginAsOwner(page);

    await page.reload();
    await expect(page).toHaveURL(/\/owner$/);
    await expect(page.getByText("카카오 로그인")).toBeVisible();
  });

  test("로그아웃하면 로그인 화면으로 돌아간다", async ({ page }) => {
    await loginAsOwner(page);

    await page.getByRole("button", { name: "로그아웃", exact: true }).click();
    await page.getByRole("button", { name: "로그아웃하기" }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("로그인이 풀리면(401) 알리고 로그인 화면으로 보낸다", async ({ page }) => {
    await loginAsOwner(page);

    await page.goto("/owner?mock=unauthorized");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText("로그인이 풀렸어요")).toBeVisible();
  });

  test("트럭이 없는 사장님은 가게를 등록하고 홈으로 간다", async ({ page }) => {
    await loginAsOwner(page);

    await page.goto("/owner?truck=none");
    await expect(page).toHaveURL(/\/owner\/setup/);
    await expect(page.getByRole("heading", { name: "가게 이름을 알려 주세요" })).toBeVisible();

    // 버튼은 늘 눌린다. 빈 채로 누르면 그때 무엇을 해야 하는지 알린다
    await page.getByRole("button", { name: "가게 등록하기" }).click();
    await expect(page.getByText("가게 이름을 적어 주세요")).toBeVisible();

    await page.getByRole("textbox", { name: "가게 이름" }).fill("연남 붕어빵");
    await page.getByRole("button", { name: "가게 등록하기" }).click();
    await expect(page).toHaveURL(/\/owner$/);
    await expect(page.getByText("가게를 등록했어요")).toBeVisible();
  });
});

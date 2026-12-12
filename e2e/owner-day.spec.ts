import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, loginAsOwner, settingRow } from "./helpers";

/*
 * 사장님의 하루 — 이 앱의 핵심 흐름. 위치 → 영업시간 → 메뉴 → 오픈 → 마감.
 *
 * 목데이터가 브라우저 메모리에 있어서, 흐름 중간에 page.goto를 쓰면 처음으로 돌아간다.
 * 그래서 하단 탭 · 버튼으로만 옮겨 다닌다(e2e/helpers.ts).
 */

test("위치 · 영업시간 · 메뉴를 정하고 오픈한다", async ({ page }) => {
  await loginAsOwner(page);

  // 처음에는 아무것도 정하지 않아 오픈할 수 없다
  await expect(page.getByRole("button", { name: "지금 오픈하기" })).toBeDisabled();
  await expect(page.getByText("위치와 메뉴를 정하면 오픈할 수 있어요")).toBeVisible();

  await test.step("위치 — 자주 가는 장소에서 고른다", async () => {
    await page.getByRole("link", { name: "위치 정하기" }).click();
    await expect(page).toHaveURL(/\/owner\/location/);
    await expectNoHorizontalOverflow(page);

    await page.getByRole("button", { name: /^홍대입구역 3번 출구 홍대입구역/ }).click();
    await page.getByRole("button", { name: "이 위치로 정하기" }).click();

    await expect(page).toHaveURL(/\/owner$/);
    await expect(settingRow(page, "위치")).toContainText("홍대입구역 3번 출구 앞");
  });

  await test.step("영업시간 — 시트에서 저장한다", async () => {
    await page.getByRole("button", { name: /^영업시간/ }).click();
    await expect(page.getByRole("heading", { name: "영업시간 정하기" })).toBeVisible();
    await page.getByRole("button", { name: "영업시간 저장하기" }).click();

    await expect(settingRow(page, "영업시간")).toContainText("오후 4시 ~ 오후 9시");
  });

  await test.step("메뉴 — 어제 메뉴를 불러오고 하나를 품절로 바꾼다", async () => {
    await page.getByRole("link", { name: "메뉴 정하기" }).last().click();
    await expect(page).toHaveURL(/\/owner\/menu/);
    await expect(page.getByText("오늘 팔 메뉴가 아직 없어요")).toBeVisible();

    await page.getByRole("button", { name: "어제 메뉴 불러오기" }).click();
    await expect(page.getByText("어제 메뉴 3개를 불러왔어요")).toBeVisible();
    await expect(page.getByRole("list", { name: "메뉴 목록" }).getByRole("listitem")).toHaveCount(3);
    await expectNoHorizontalOverflow(page);

    // 품절 스위치는 누르는 순간 바뀌고 저장된다
    const card = page.getByRole("listitem").filter({ hasText: "타코야끼 12알" });
    const soldOut = card.getByRole("switch", { name: "품절" });
    await soldOut.click();
    await expect(soldOut).toHaveAttribute("aria-checked", "true");
    await expect(page.getByText("품절로 바꿨어요")).toBeVisible();

    await page.getByRole("button", { name: "이 메뉴로 정하기" }).click();
    await expect(page).toHaveURL(/\/owner$/);
    await expect(settingRow(page, "메뉴")).toContainText("타코야끼 8알 외 2개");
  });

  await test.step("오픈 — 공유 링크가 생긴다", async () => {
    await expect(page.getByText("준비 끝! 이제 오픈만 하면 돼요")).toBeVisible();
    await page.getByRole("button", { name: "지금 오픈하기" }).click();

    const done = page.getByRole("dialog").filter({ hasText: "오픈했어요" });
    await expect(done).toBeVisible();
    await expect(done.getByText("/t/takoyaki-dalin")).toBeVisible();
    await done.getByRole("button", { name: "닫기" }).click();

    await expect(page.getByText("지금 영업 중")).toBeVisible();
    await expect(page.getByRole("button", { name: "링크 복사하기" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});

test("영업 중이면 확인을 거쳐 마감한다", async ({ page }) => {
  await loginAsOwner(page);
  await page.goto("/owner?session=open");
  await expect(page.getByText("지금 영업 중")).toBeVisible();

  await page.getByRole("button", { name: "오늘 영업 마감하기" }).click();
  const confirm = page.getByRole("dialog").filter({ hasText: "오늘 영업을 마감할까요?" });
  await expect(confirm).toBeVisible();

  // "계속 영업할래요"는 아무것도 바꾸지 않는다
  await confirm.getByRole("button", { name: "계속 영업할래요" }).click();
  await expect(page.getByText("지금 영업 중")).toBeVisible();

  await page.getByRole("button", { name: "오늘 영업 마감하기" }).click();
  await confirm.getByRole("button", { name: "마감하기", exact: true }).click();

  await expect(page.getByText("오늘도 영업 수고하셨어요")).toBeVisible();
  await expect(page.getByText("오늘 영업을 마감했어요")).toBeVisible();
});

import { expect, type Page } from "@playwright/test";

/*
 * E2E 공용 도우미. 테스트는 목데이터 빌드에 붙는다(playwright.config.ts).
 *
 * 목데이터는 **브라우저 메모리**에 있다(src/lib/mock/). 그래서
 * - 테스트마다 새 페이지라 늘 같은 데이터로 시작한다
 * - `page.goto`로 새로 열면 그때까지 바꾼 목데이터가 처음으로 돌아간다.
 *   흐름을 이어 확인할 때는 화면의 링크·버튼으로 옮겨 다닌다(클라이언트 이동)
 * - 로그인은 localStorage에 남아서 `page.goto` 뒤에도 유지된다
 */

/** 시험용(목) 카카오 로그인으로 사장님 홈까지 들어간다 */
export async function loginAsOwner(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "카카오로 시작하기" }).click();
  await expect(page).toHaveURL(/\/owner$/);
  await expect(page.getByText("타코야끼 달인")).toBeVisible();
}

/**
 * 가로로 넘치지 않는가. 360px 폭에서 깨지지 않음(CLAUDE.md 완료 기준)을 기계로 본다.
 * 문서 폭이 화면 폭보다 넓으면 옆으로 밀리는 요소가 있다는 뜻이다.
 */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, "가로로 넘치는 요소가 있다").toBeLessThanOrEqual(clientWidth);
}

/** 사장님 홈의 설정 줄(위치 · 영업시간 · 메뉴) 하나. 줄 안의 값을 확인할 때 쓴다 */
export function settingRow(page: Page, label: "위치" | "영업시간" | "메뉴") {
  return page
    .getByRole("list", { name: "오늘 영업 설정" })
    .getByRole("listitem")
    .filter({ hasText: label });
}

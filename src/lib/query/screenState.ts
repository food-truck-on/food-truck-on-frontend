import type { UseQueryResult } from "@tanstack/react-query";

/**
 * 쿼리 여러 개를 보고 화면이 무엇을 그릴지 정한다. 데이터를 불러오는 화면의 네 상태 중 셋이다
 * (빈 상태는 성공한 데이터를 보고 화면이 가른다 — frontend.md "반드시 함께 구현할 것").
 *
 *   success  모두 데이터가 있다. 뒤에서 다시 불러오다 실패해도 있던 데이터를 계속 보인다
 *   error    데이터가 없는 쿼리가 실패했고, 지금 다시 부르는 중도 아니다
 *   loading  그 밖. "다시 불러오기"를 누른 직후도 여기다 — 에러 화면 대신 스켈레톤이 보인다
 *
 * 쿼리를 하나씩 isPending · isError로 가르면 "다시 불러오기"를 눌러도 에러 화면이 그대로 남는다.
 * React Query는 다시 부르는 동안에도 status를 error로 두기 때문이다.
 */
export function screenState(
  ...queries: Pick<UseQueryResult, "data" | "isError" | "isFetching">[]
): "loading" | "error" | "success" {
  if (queries.every((q) => q.data !== undefined)) return "success";
  if (queries.some((q) => q.data === undefined && q.isError && !q.isFetching)) return "error";
  return "loading";
}

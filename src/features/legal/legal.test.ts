import { describe, expect, it } from "vitest";
import { pending, pendingItems, splitPending } from "./legal";
import { locationTerms } from "./locationTerms";
import { privacy } from "./privacy";
import { terms } from "./terms";

describe("splitPending", () => {
  it("확인 필요 조각만 따로 떼어 낸다", () => {
    expect(splitPending(`운영자는 ${pending("운영자 이름")}입니다.`)).toEqual([
      { text: "운영자는 ", pending: false },
      { text: "확인 필요: 운영자 이름", pending: true },
      { text: "입니다.", pending: false },
    ]);
  });

  it("확인 필요가 없으면 문장 그대로 한 조각이다", () => {
    expect(splitPending("그대로")).toEqual([{ text: "그대로", pending: false }]);
  });

  it("한 문장에 여러 개여도 모두 찾는다", () => {
    const parts = splitPending(`${pending("가")}와 ${pending("나")}`);
    expect(parts.filter((part) => part.pending).map((part) => part.text)).toEqual(["확인 필요: 가", "확인 필요: 나"]);
  });
});

/*
 * 아직 받지 못한 사실 목록. 값을 채우면 여기서 빠진다 — 이 테스트를 같이 고친다.
 * 목록이 비면 두 문서가 검수에 낼 수 있는 상태다(scripts/build-toss.mjs도 같은 표시를 본다).
 */
describe("남은 확인 필요 항목", () => {
  it("이용약관 — 다 채웠다(2026-12-18)", () => {
    expect(pendingItems(terms)).toEqual([]);
  });

  it("개인정보처리방침 — 백엔드 답을 기다린다", () => {
    expect(pendingItems(privacy)).toEqual([
      "확인 필요: 카카오·구글 로그인으로 서버에 저장하는 항목(이메일 등)",
      "확인 필요: 서버 접속 기록(IP·접속 시각)을 남기는지와 보관 기간",
      "확인 필요: 탈퇴 뒤에도 법령에 따라 따로 보관하는 정보가 있는지",
      "확인 필요: 손님이 보낸 위치를 서버가 기록으로 남기는지와 그 기간",
      "확인 필요: 서버와 데이터베이스가 있는 나라(Railway 리전)",
    ]);
  });

  it("위치기반서비스 이용약관 — 백엔드 답과 신고 정보를 기다린다", () => {
    expect(pendingItems(locationTerms)).toEqual([
      "확인 필요: 손님이 보낸 위치를 서버가 기록으로 남기는지와 그 기간",
      "확인 필요: 위치정보 이용·제공 사실 확인자료를 자동으로 남기는 방법과 보관 기간",
      "확인 필요: 사업자 주소(위치기반서비스사업 신고에 쓴 주소)",
      "확인 필요: 위치기반서비스사업 신고번호",
    ]);
  });
});

describe("문서 모양", () => {
  it.each([terms, privacy, locationTerms])("$title — 비어 있는 조항이 없고 제목이 겹치지 않는다", (doc) => {
    for (const section of doc.sections) expect(section.body.length, section.heading).toBeGreaterThan(0);
    const headings = doc.sections.map((section) => section.heading);
    expect(new Set(headings).size).toBe(headings.length);
  });
});

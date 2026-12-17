/**
 * 이용약관 · 개인정보처리방침 · 위치기반서비스 이용약관(app/terms, app/privacy, app/location-terms)이
 * 같이 쓰는 타입과 사실 값. (2026-12-17, 앱인토스 2단계)
 *
 * **아직 받지 못한 사실은 `pending("무엇")`으로 둔다.** 화면에는 "확인 필요: 무엇"이 눈에 띄게 표시되고,
 * 앱인토스 빌드(`npm run build:toss`)는 이 표시가 남아 있으면 멈춘다(scripts/build-toss.mjs).
 * 값을 받으면 `pending(...)`을 실제 문장으로 바꾼다. 문장을 지어내 채우지 않는다 — 법적 문서라서 틀린 사실이 빈칸보다 나쁘다.
 *
 * 본문 초안은 코드에서 확인한 사실로만 썼다. 법적 검토는 운영자가 한다(docs/plan/2026-12-13-apps-in-toss.md 2단계).
 */

export type LegalBlock = string | { list: string[] };

export type LegalSection = { heading: string; body: LegalBlock[] };

export type LegalDoc = {
  title: string;
  effectiveDate: string;
  intro: string;
  sections: LegalSection[];
};

/** 화면과 빌드 검사가 같이 찾는 표시. 글자를 바꾸면 scripts/build-toss.mjs의 검사도 같이 바꾼다 */
export const PENDING_LABEL = "확인 필요";

export function pending(what: string): string {
  return `〔${PENDING_LABEL}: ${what}〕`;
}

/** 문장을 일반 글자와 "확인 필요" 조각으로 나눈다. LegalDocument가 확인 필요 조각만 강조한다 */
export function splitPending(text: string): { text: string; pending: boolean }[] {
  const parts: { text: string; pending: boolean }[] = [];
  const pattern = new RegExp(`〔${PENDING_LABEL}: ([^〕]+)〕`, "g");
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start), pending: false });
    parts.push({ text: `${PENDING_LABEL}: ${match[1]}`, pending: true });
    last = start + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), pending: false });
  return parts;
}

/** 문서에 남은 "확인 필요" 항목 이름 목록. 테스트와 완료 점검에 쓴다 */
export function pendingItems(doc: LegalDoc): string[] {
  const texts = [
    doc.effectiveDate,
    doc.intro,
    ...doc.sections.flatMap((section) => [
      section.heading,
      ...section.body.flatMap((block) => (typeof block === "string" ? [block] : block.list)),
    ]),
  ];
  return [
    ...new Set(
      texts.flatMap((text) => splitPending(text).filter((part) => part.pending)).map((part) => part.text),
    ),
  ];
}

/**
 * 운영 주체(2026-12-18 사용자 확정). 공개 페이지와 레포에 그대로 나간다.
 * - 개인정보 보호책임자 · 위치정보관리책임자는 한 사람으로 둔다. 문의 메일의 주인이라 정예진
 * - 시행일은 세 문서가 같이 쓴다. 한 문서만 고칠 때는 문서별로 따로 둔다
 */
export const OPERATOR = {
  name: "김세중, 정예진",
  privacyOfficer: "정예진",
  contact: "yejin010123@gmail.com",
  effectiveDate: "2026년 12월 18일",
};

/**
 * 위치정보법 때문에 위치기반서비스 이용약관(app/location-terms)에 적어야 하는 사업자 정보(2026-12-18, 사용자가 "필요하다"고 정함).
 * 신고는 운영자가 직접 한다. 신고하면서 정한 주소와 받은 신고번호를 넣는다.
 */
export const LOCATION_BUSINESS = {
  address: pending("사업자 주소(위치기반서비스사업 신고에 쓴 주소)"),
  reportNumber: pending("위치기반서비스사업 신고번호"),
};

/**
 * 백엔드에 확인할 사실(2026-12-17 기준 사용자가 백엔드에 묻는 중).
 * 프론트 코드로 확인되는 사실은 본문에 바로 썼고, 서버 안에서 일어나는 일만 여기 둔다.
 */
export const BACKEND_FACTS = {
  /** 소셜 로그인으로 받아 저장하는 항목. 프론트가 받는 건 회원 id와 닉네임뿐이다(lib/api/types.ts SocialLoginResult) */
  loginFields: pending("카카오·구글 로그인으로 서버에 저장하는 항목(이메일 등)"),
  /** 손님이 주변 트럭을 찾을 때 보낸 위도·경도(lib/api/nearby.ts)를 서버가 남기는지 */
  customerLocationStored: pending("손님이 보낸 위치를 서버가 기록으로 남기는지와 그 기간"),
  /** 서버 접속 기록(IP 등)을 남기는지와 기간 */
  accessLogs: pending("서버 접속 기록(IP·접속 시각)을 남기는지와 보관 기간"),
  /** 법령에 따라 따로 보관하는 정보가 있는지 */
  legalRetention: pending("탈퇴 뒤에도 법령에 따라 따로 보관하는 정보가 있는지"),
  /** Railway 서버·DB가 있는 나라. 해외면 국외 이전 항목과 토스 콘솔 동의문이 필요하다 */
  serverRegion: pending("서버와 데이터베이스가 있는 나라(Railway 리전)"),
  /** 위치정보법은 위치정보 이용·제공 사실 확인자료를 시스템에 자동으로 기록·보존하라고 한다. 어떻게 남기는지와 기간 */
  locationAuditLog: pending("위치정보 이용·제공 사실 확인자료를 자동으로 남기는 방법과 보관 기간"),
};

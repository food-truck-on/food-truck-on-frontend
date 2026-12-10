import type { Metadata } from "next";
import { NearbyScreen } from "@/features/customer/nearby/NearbyScreen";

export const metadata: Metadata = {
  // 뒤에 " · 오늘 어디서 팔아요"가 붙는다(app/layout.tsx의 title.template)
  title: "내 주변 푸드트럭",
};

/*
 * 손님 — 주변 트럭. 로그인 없이 연다. 하단 탭은 두지 않는다(지도 + 목록 + 시트).
 * 위치를 브라우저에서 받아야 해서 화면은 전부 클라이언트 컴포넌트다(NearbyScreen).
 *
 * 네 상태(로딩 · 에러 · 빈 상태 · 성공)와 위치 권한 요청 · 거부 화면은 NearbyScreen 안에 있다.
 * 목데이터 확인: ?at=hongdae · ?mock=slow | error | empty (lib/mock/nearbyTrucks.ts)
 */
export default function NearbyPage() {
  return <NearbyScreen />;
}

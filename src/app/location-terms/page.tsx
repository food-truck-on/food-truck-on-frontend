import type { Metadata } from "next";
import { LegalDocument } from "@/features/legal/LegalDocument";
import { locationTerms } from "@/features/legal/locationTerms";

export const metadata: Metadata = { title: locationTerms.title };

/**
 * 위치기반서비스 이용약관. 정적 페이지라 웹 · 앱인토스 빌드에 모두 있다(2026-12-18, 앱인토스 2단계).
 * 손님 주변 찾기(/nearby)와 사장님 "현재 위치"가 위치를 쓴다. 본문은 features/legal/locationTerms.ts.
 */
export default function LocationTermsPage() {
  return <LegalDocument doc={locationTerms} />;
}

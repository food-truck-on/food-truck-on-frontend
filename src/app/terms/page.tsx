import type { Metadata } from "next";
import { LegalDocument } from "@/features/legal/LegalDocument";
import { terms } from "@/features/legal/terms";

export const metadata: Metadata = { title: terms.title };

/**
 * 이용약관. 정적 페이지라 웹 · 앱인토스 빌드에 모두 있다(2026-12-17, 앱인토스 2단계).
 * 앱인토스 콘솔의 약관 URL이 이 주소다. 본문은 features/legal/terms.ts.
 */
export default function TermsPage() {
  return <LegalDocument doc={terms} />;
}

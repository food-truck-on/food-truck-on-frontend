import type { Metadata } from "next";
import { LegalDocument } from "@/features/legal/LegalDocument";
import { privacy } from "@/features/legal/privacy";

export const metadata: Metadata = { title: privacy.title };

/**
 * 개인정보처리방침. 정적 페이지라 웹 · 앱인토스 빌드에 모두 있다(2026-12-17, 앱인토스 2단계).
 * 앱인토스 콘솔의 개인정보처리방침 URL이 이 주소다. 본문은 features/legal/privacy.ts.
 */
export default function PrivacyPage() {
  return <LegalDocument doc={privacy} />;
}

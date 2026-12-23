import type { Metadata } from "next"
import { privacyPolicy } from "@/components/legal-content"
import { LegalPage } from "@/components/legal-page"

export const metadata: Metadata = {
  title: `${privacyPolicy.title} | The Blue Ladder Group`,
  description: privacyPolicy.description,
  alternates: { canonical: privacyPolicy.path },
}

export default function PrivacyPolicyPage() {
  return <LegalPage document={privacyPolicy} />
}

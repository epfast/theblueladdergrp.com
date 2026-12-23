import type { Metadata } from "next"
import { termsOfService } from "@/components/legal-content"
import { LegalPage } from "@/components/legal-page"

export const metadata: Metadata = {
  title: `${termsOfService.title} | The Blue Ladder Group`,
  description: termsOfService.description,
  alternates: { canonical: termsOfService.path },
}

export default function TermsOfServicePage() {
  return <LegalPage document={termsOfService} />
}

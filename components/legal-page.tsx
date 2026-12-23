import { PageHero } from "@/components/page-hero"
import { LegalBody, legalEffectiveDate, type LegalDocument } from "@/components/legal-content"

export function LegalPage({ document }: { document: LegalDocument }) {
  return (
    <div className="flex flex-col">
      <PageHero
        title={document.title}
        description={`Effective date: ${legalEffectiveDate}`}
        image="/about.jpg"
        imageAlt=""
      />
      <section className="py-20">
        <div className="container">
          <div className="mx-auto max-w-3xl space-y-10 text-lg text-muted-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-foreground [&_p]:mt-4 [&_strong]:text-foreground [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
            <LegalBody document={document} noticeClassName="border-l-4 border-primary pl-6" />
          </div>
        </div>
      </section>
    </div>
  )
}

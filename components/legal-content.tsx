import { Fragment, type ReactNode } from "react"
import Link from "next/link"
import legal from "@/lib/legal.json"

/**
 * Renders the Privacy Policy and Terms of Service. The wording lives in lib/legal.json
 * its text may hold **bold** and [label](href), nothing else.
 */
type Block = string | { list: string[] } | { contact: string[] }
type Section = { id: string; heading: string; blocks: Block[] }
export type LegalDocument = {
  title: string
  path: string
  description: string
  notice?: { heading: string; text: string }
  intro: string[]
  sections: Section[]
}

export const privacyPolicy = legal.privacy as LegalDocument
export const termsOfService = legal.terms as LegalDocument
export const legalEffectiveDate: string = legal.effectiveDate

const TOKEN = /(\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/g

export function LegalInline({ text }: { text: string }): ReactNode {
  return text.split(TOKEN).map((part, i) => {
    if (part.startsWith("**")) {
      return (
        <strong key={i}>
          <LegalInline text={part.slice(2, -2)} />
        </strong>
      )
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    if (!link) return <Fragment key={i}>{part}</Fragment>
    const [, label, href] = link
    if (href.startsWith("/")) {
      return (
        <Link key={i} href={href} className="break-words">
          {label}
        </Link>
      )
    }
    return (
      <a key={i} href={href} className="break-words">
        {label}
      </a>
    )
  })
}

export function LegalBlocks({ blocks }: { blocks: Block[] }) {
  return blocks.map((block, i) => {
    if (typeof block === "string") {
      return (
        <p key={i}>
          <LegalInline text={block} />
        </p>
      )
    }
    if ("list" in block) {
      return (
        <ul key={i}>
          {block.list.map((item) => (
            <li key={item}>
              <LegalInline text={item} />
            </li>
          ))}
        </ul>
      )
    }
    return (
      <p key={i}>
        {block.contact.map((line, n) => (
          <Fragment key={line}>
            {n > 0 && <br />}
            <LegalInline text={line} />
          </Fragment>
        ))}
      </p>
    )
  })
}

export function LegalBody({ document: doc, noticeClassName = "" }: { document: LegalDocument; noticeClassName?: string }) {
  return (
    <>
      {doc.notice && (
        <section className={noticeClassName}>
          <h2>{doc.notice.heading}</h2>
          <LegalBlocks blocks={[doc.notice.text]} />
        </section>
      )}
      <section>
        <LegalBlocks blocks={doc.intro} />
      </section>
      {doc.sections.map((section) => (
        <section key={section.id} id={section.id} className="scroll-mt-28">
          <h2>{section.heading}</h2>
          <LegalBlocks blocks={section.blocks} />
        </section>
      ))}
    </>
  )
}

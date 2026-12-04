import type { Metadata } from "next"
import LoadMore from "@/components/LoadMore"
import Shell from "@/components/Shell"
import { Breadcrumbs, JsonLd, PageHero } from "@/components/sections"
import { getFaqPage, getFaqs, getSettings } from "@/lib/api"
import { getFaqSchema } from "@/lib/schema"
import { buildMetadata } from "@/lib/seo"
import { SmartLink } from "@/components/SmartLink"

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata((await getFaqPage()).seo, undefined, "/faq")
}

export default async function Page() {
  const [page, faqs, settings] = await Promise.all([getFaqPage(), getFaqs(), getSettings()])
  const { more } = page
  return (
    <Shell>
      <JsonLd data={getFaqSchema(faqs)} />
      <PageHero hero={page.hero} />
      <section className="page-section section-light">
        <div className="container">
          <Breadcrumbs homeLabel={settings.labels.home} items={[{ label: page.breadcrumbLabel }]} />
          <LoadMore className="faq-list" label={settings.labels.loadMore}>
            {faqs.map((faq) => (
              <details key={faq.question} name="rider-questions">
                <summary>{faq.question}<span>+</span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </LoadMore>
          <p className="faq-more">
            {more.beforeEmail} <SmartLink href={`mailto:${settings.contact.email}`}>{settings.contact.email}</SmartLink> {more.between} <SmartLink href={more.linkUrl}>{more.linkLabel}</SmartLink>.
          </p>
        </div>
      </section>
    </Shell>
  )
}

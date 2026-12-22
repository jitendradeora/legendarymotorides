import type { Metadata } from "next"
import { Suspense } from "react"
import FeedbackForm from "@/components/FeedbackForm"
import Shell from "@/components/Shell"
import { getSettings } from "@/lib/api"
import { FEEDBACK_COPY } from "@/lib/feedback"

/** Private page: reached only from the link in the invite email. Hidden from search engines, the sitemap and the menus. */
export const metadata: Metadata = {
  title: "Post-trip questionnaire",
  robots: { index: false, follow: false, nocache: true },
}

export default async function Page() {
  const settings = await getSettings()
  return (
    <Shell>
      <section className="feedback-page section-sand">
        <div className="container feedback-wrap">
          <p className="eyebrow"><span />{settings.brand.siteName}</p>
          <h1>{FEEDBACK_COPY.title}</h1>
          <p className="feedback-intro">{FEEDBACK_COPY.intro}</p>
          <Suspense fallback={<p className="form-note">{FEEDBACK_COPY.loading}</p>}>
            <FeedbackForm />
          </Suspense>
        </div>
      </section>
    </Shell>
  )
}

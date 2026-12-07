import type { MetadataRoute } from "next"
import { getAllSlugs, getStaticPageDates } from "@/lib/api"
import { siteUrl } from "@/lib/seo"

const STATIC_ROUTES = [
  "/", "/destinations", "/motorcycle-tours", "/tour-calendar", "/fixed-departures", "/join-tour", "/custom-tours", "/insights",
  "/gallery", "/faq", "/about", "/contact", "/terms-and-conditions", "/payment-policy", "/cancellation-and-refund", "/privacy-policy",
]

/** Used only when WordPress cannot give a modified date for a static page. */
const STATIC_LASTMOD = "2026-12-07"

/** WordPress returns dates like 2026-11-24T17:36:21 (site time, no zone); an unreadable value means "no lastmod". */
function modifiedDate(value?: string | null) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

/** Sitemap built from WordPress content so new destinations, tours and insights appear automatically. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, pageDates] = await Promise.all([getAllSlugs(), getStaticPageDates()])
  const base = siteUrl()
  const entry = (path: string, modified?: string | null) => {
    const lastModified = modifiedDate(modified)
    return { url: path === "/" ? `${base}/` : `${base}${path}`, ...(lastModified ? { lastModified } : {}) }
  }
  const newest = [...slugs.destinations, ...slugs.tours, ...slugs.insights]
    .map((item) => modifiedDate(item.modified)?.getTime() ?? 0)
    .reduce((a, b) => Math.max(a, b), 0)
  return [
    ...STATIC_ROUTES.map((path) => entry(path, path === "/" ? (newest ? new Date(newest).toISOString() : STATIC_LASTMOD) : (pageDates[path] ?? STATIC_LASTMOD))),
    ...slugs.destinations.map((d) => entry(`/destinations/${d.slug}`, d.modified)),
    ...slugs.tours.map((t) => entry(`/motorcycle-tours/${t.slug}`, t.modified)),
    ...slugs.insights.map((a) => entry(`/insights/${a.slug}`, a.modified)),
  ]
}

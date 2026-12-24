import type { Metadata } from "next"
import { getSettings } from "./api"
import { plain } from "./format"
import type { Img, Seo } from "./types"

/** Public address of the live site. Used when NEXT_PUBLIC_SITE_URL is missing or wrongly points at localhost in production. */
const PRODUCTION_SITE_URL = "https://legendarymotorides.com"

export function siteUrl() {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "")
  if (process.env.NODE_ENV === "production") {
    return !configured || /localhost|127\.0\.0\.1/.test(configured) ? PRODUCTION_SITE_URL : configured
  }
  return configured || "http://localhost:8443"
}

/** Search engines cut descriptions at about 160 characters, so long text is shortened at a word boundary. */
export function trimDescription(text: string | null | undefined, max = 160) {
  const clean = (text ?? "").replace(/\s+/g, " ").trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(" ")
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.\-–—]+$/, "")}…`
}

/** Clean keyword list from the WordPress SEO group (trimmed, no blanks, no repeats). */
export function seoKeywords(seo: Seo): string[] {
  const list = (seo?.keyword ?? []).map((word) => word.trim()).filter(Boolean)
  return list.filter((word, index) => list.findIndex((other) => other.toLowerCase() === word.toLowerCase()) === index)
}

/**
 * Page metadata from a WordPress SEO group, falling back to the defaults in Site Settings.
 * Pass the page path (for example "/about") to add a self-referencing canonical and og:url.
 */
export async function buildMetadata(seo: Seo, fallback?: { title?: string; description?: string; image?: Img }, path?: string): Promise<Metadata> {
  const settings = await getSettings()
  const title = plain(seo?.title) || fallback?.title || settings.seoDefaults.title
  const description = seo?.description || trimDescription(fallback?.description) || settings.seoDefaults.description
  const image = seo?.image ?? fallback?.image ?? settings.seoDefaults.shareImage
  const keywords = seoKeywords(seo)
  return {
    title,
    description,
    ...(keywords.length ? { keywords } : {}),
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: {
      type: "website",
      siteName: settings.brand.siteName,
      locale: settings.seoDefaults.locale,
      ...(path ? { url: path } : {}),
      title,
      description,
      ...(image ? { images: [{ url: image.sourceUrl, alt: image.altText ?? "" }] } : {}),
    },
    twitter: { title, description, ...(image ? { images: [image.sourceUrl] } : {}) },
  }
}

import { siteUrl } from "./seo"
import type { Img, SiteSettings } from "./types"

const organizationId = () => `${siteUrl()}/#organization`

export function getSiteSchema(settings: SiteSettings) {
  const { brand, contact, seoDefaults, socialLinks } = settings
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "TravelAgency"],
        "@id": organizationId(),
        name: brand.legalName,
        url: `${siteUrl()}/`,
        description: seoDefaults.description,
        ...(brand.logo ? { logo: brand.logo.sourceUrl } : {}),
        ...(seoDefaults.shareImage ? { image: seoDefaults.shareImage.sourceUrl } : {}),
        email: [contact.email, contact.alternateEmail].filter(Boolean),
        telephone: contact.phones.map((phone) => phone.display),
        sameAs: socialLinks.map((social) => social.url),
        address: {
          "@type": "PostalAddress",
          streetAddress: contact.street,
          addressLocality: contact.locality,
          postalCode: contact.postalCode,
          addressCountry: contact.countryCode,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl()}/#website`,
        url: `${siteUrl()}/`,
        name: brand.siteName,
        description: seoDefaults.description,
        publisher: { "@id": organizationId() },
        inLanguage: seoDefaults.locale.replace("_", "-"),
      },
    ],
  }
}

export function getFaqSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
  }
}

export function getBreadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: `${siteUrl()}${item.path}` })),
  }
}

/** Reads a price written like "US $3,600 per rider". Returns nothing when the currency is not clearly USD, rather than guessing. */
export function parsePrice(text: string | null | undefined) {
  const match = /(?:US\s*\$|USD\s*)\s*([\d,]+(?:\.\d+)?)/i.exec(text ?? "")
  const amount = match ? match[1].replace(/,/g, "") : ""
  return amount ? { price: amount, currency: "USD" } : null
}

export function getTourSchema(tour: { name: string; description: string; image: Img; path: string; areaServed: string; price?: string; keywords?: string[]; itinerary?: { title: string; description?: string }[] }) {
  const offer = parsePrice(tour.price)
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.name,
    description: tour.description,
    url: `${siteUrl()}${tour.path}`,
    ...(tour.keywords?.length ? { keywords: tour.keywords.join(", ") } : {}),
    ...(tour.image ? { image: tour.image.sourceUrl } : {}),
    provider: { "@id": organizationId() },
    itinerary: tour.itinerary?.length
      ? {
          "@type": "ItemList",
          numberOfItems: tour.itinerary.length,
          itemListElement: tour.itinerary.map((stop, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: { "@type": "TouristAttraction", name: stop.title, ...(stop.description ? { description: stop.description.slice(0, 300) } : {}) },
          })),
        }
      : { "@type": "Place", name: tour.areaServed },
    ...(offer
      ? { offers: { "@type": "Offer", price: offer.price, priceCurrency: offer.currency, availability: "https://schema.org/InStock", url: `${siteUrl()}${tour.path}` } }
      : {}),
  }
}

export function getArticleSchema(article: { title: string; description: string; image: Img; path: string; keywords?: string[]; datePublished?: string; dateModified?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.description,
    ...(article.keywords?.length ? { keywords: article.keywords.join(", ") } : {}),
    ...(article.image ? { image: article.image.sourceUrl } : {}),
    ...(article.datePublished ? { datePublished: article.datePublished } : {}),
    ...(article.dateModified ? { dateModified: article.dateModified } : {}),
    mainEntityOfPage: `${siteUrl()}${article.path}`,
    author: { "@id": organizationId() },
    publisher: { "@id": organizationId() },
  }
}

export function serializeSchema(schema: unknown) {
  return JSON.stringify(schema).replace(/</g, "\\u003c")
}

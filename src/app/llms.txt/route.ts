import { getDestinations, getFaqs, getInsights, getSettings, getTeam, getTours } from "@/lib/api"
import { decode, plain } from "@/lib/format"
import { siteUrl } from "@/lib/seo"

export const revalidate = 3600

const clean = (text: string | null | undefined, max = 0) => {
  const value = decode((text ?? "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim()
  return max && value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value
}
const bullets = (items: { text: string }[] | null | undefined) => (items ?? []).map((i) => clean(i.text)).filter(Boolean)

/** llms.txt built from WordPress, so it always matches the live site. */
export async function GET() {
  const [settings, destinations, tours, insights, team, faqs] = await Promise.all([
    getSettings(), getDestinations(), getTours(), getInsights(), getTeam(), getFaqs(),
  ])
  const base = siteUrl()
  const { brand, contact, socialLinks, reviewLinks } = settings
  const out: string[] = []
  const add = (...lines: string[]) => out.push(...lines)

  add(`# ${brand.siteName}`, "", `> ${clean(brand.tagline)}`, "", clean(brand.about), "")
  add("## Tours", "")
  for (const t of tours) {
    const facts = [t.duration, t.distance, t.season && `Best time: ${t.season}`, t.price && `Price: ${t.price}`, t.groupSize && `Group size: ${t.groupSize}`, t.terrain && `Terrain: ${t.terrain}`, t.accommodation && `Stay: ${t.accommodation}`]
      .map((f) => clean(f)).filter(Boolean).join(" | ")
    add(`### [${plain(t.title)}](${base}/motorcycle-tours/${t.slug})`, "", clean(t.description, 400), facts ? `- ${facts}` : "")
    const highlights = bullets(t.highlights)
    if (highlights.length) add("", "Highlights:", ...highlights.map((h) => `- ${h}`))
    if (t.itinerary?.length) add("", "Itinerary:", ...t.itinerary.map((d) => `- ${clean(d.phase)}: ${plain(d.title)}`))
    const inc = bullets(t.includes), exc = bullets(t.excludes)
    if (inc.length) add("", `Included: ${inc.join("; ")}`)
    if (exc.length) add("", `Not included: ${exc.join("; ")}`)
    add("")
  }
  add("## Destinations", "")
  for (const d of destinations) add(`- [${plain(d.title)}](${base}/destinations/${d.slug}): ${[d.region, clean(d.description, 220)].filter(Boolean).join(". ")}`)
  add("", "## Key pages", "", `- [Tour calendar](${base}/tour-calendar)`, `- [Fixed departures](${base}/fixed-departures)`, `- [Join a tour](${base}/join-tour)`, `- [Custom tours](${base}/custom-tours)`, `- [Gallery](${base}/gallery)`, `- [About](${base}/about)`, `- [Contact](${base}/contact)`, `- [FAQ](${base}/faq)`, `- [Insights](${base}/insights)`, "")
  if (insights.length) add("## Insights", "", ...insights.map((a) => `- [${plain(a.title)}](${base}/insights/${a.slug}): ${clean(a.description, 200)}`), "")
  if (faqs.length) add("## Frequently asked questions", "", ...faqs.flatMap((f) => [`**${clean(f.question)}**`, clean(f.answer, 600), ""]))
  if (team.length) add("## Team", "", ...team.map((m) => `- ${plain(m.title)}, ${clean(m.role)}`), "")
  add("## Policies", "", `- [Terms and conditions](${base}/terms-and-conditions)`, `- [Payment policy](${base}/payment-policy)`, `- [Cancellation and refund](${base}/cancellation-and-refund)`, `- [Privacy policy](${base}/privacy-policy)`, "")
  add("## Contact", "", `- Company: ${brand.legalName}`, `- Website: ${base}/`, `- Email: ${contact.email}`)
  if (contact.alternateEmail) add(`- Alternate email: ${contact.alternateEmail}`)
  if (contact.phones.length) add(`- Phone: ${contact.phones.map((p) => p.display).join(", ")}`)
  add(`- Office: ${[contact.street, contact.locality, contact.postalCode, contact.countryName].filter(Boolean).join(", ")}`)
  for (const l of [...socialLinks, ...reviewLinks]) add(`- ${l.name}: ${l.url}`)
  add("", "A website enquiry is not a confirmed booking. Routes, dates, prices, motorcycles and inclusions are confirmed in a written proposal before travel.", "")

  return new Response(out.join("\n").replace(/\n{3,}/g, "\n\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}

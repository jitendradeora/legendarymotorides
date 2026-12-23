import { Fragment } from "react"
import type { Img } from "./types"

/** Renders a WordPress title: new lines become <br />, *words* become <em>. */
export function RichTitle({ text }: { text: string }) {
  return (
    <>
      {text.split(/\r?\n/).map((line, index) => (
        <Fragment key={index}>
          {index > 0 ? <br /> : null}
          {line.split(/\*(.+?)\*/g).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}
        </Fragment>
      ))}
    </>
  )
}

/** Same title as plain text, for metadata and attributes. */
export function plain(text: string | null | undefined) {
  return (text ?? "").replace(/\*(.+?)\*/g, "$1").replace(/\s*\r?\n\s*/g, " ").trim()
}

/** Replaces {name}-style placeholders in an editor-supplied template. */
export function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "")
}

export const src = (image: Img | undefined) => image?.sourceUrl ?? ""
export const alt = (image: Img | undefined, fallback = "") => image?.altText || fallback
export const pad = (n: number) => String(n).padStart(2, "0")
export const texts = (items: { text: string }[] | null | undefined) => (items ?? []).map((item) => item.text)

export function serializeJson(data: unknown) {
  return JSON.stringify(data).replace(/</g, String.fromCharCode(92) + "u003c")
}

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…" }

/** WordPress returns rendered titles with HTML entities (e.g. &#8217;). Decode them for plain-text use. */
export function decode(text: string | null | undefined) {
  return (text ?? "").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : match
    }
    return NAMED[entity.toLowerCase()] ?? match
  })
}

const ALLOWED_TAGS = new Set(["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "a"])
const BLOCK_TAGS = /<\/?(p|ul|ol|li)\b/i
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|svg|math|form|textarea|template)\b[\s\S]*?<\/\1\s*>/gi

function safeHref(value: string) {
  const href = value.trim()
  return /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(href) && !/[\u0000-\u001f"<>]/.test(href) ? href : ""
}

const INLINE_TAGS = new Set(["strong", "b", "em", "i", "u", "a"])

/** Closes inline tags left open and drops stray closing tags, so one typo never bolds the rest of the page. */
function balanceInline(html: string) {
  const open: string[] = []
  const closeAll = () => open.splice(0).reverse().map((name) => `</${name}>`).join("")
  const result = html.replace(/<(\/?)([a-z]+)[^>]*>/g, (tag: string, slash: string, name: string) => {
    if (INLINE_TAGS.has(name)) {
      if (!slash) { open.push(name); return tag }
      const at = open.lastIndexOf(name)
      if (at === -1) return ""
      const closing = open.splice(at).reverse().map((n) => `</${n}>`).join("")
      return closing
    }
    return closeAll() + tag
  })
  return result + closeAll()
}

/** Typed text is often hard-wrapped mid-sentence. Keep a line break only after a full stop or a bold heading. */
function softBreaks(part: string) {
  return part.replace(/\n/g, (_m, offset: number, whole: string) => (/([.!?:]|<\/(strong|b)>)\s*$/i.test(whole.slice(0, offset)) ? "<br>" : " "))
}

/**
 * WordPress itinerary text is typed by editors and can hold simple HTML (<strong>, line breaks, lists).
 * Returns safe HTML: only the tags above survive, attributes are removed (links keep a checked href),
 * and plain line breaks become paragraphs and <br> so the layout matches what was typed.
 */
export function richText(input: string | null | undefined) {
  let text = (input ?? "").replace(/\r\n?/g, "\n").trim()
  if (!text) return ""
  // A pasted editor entity version of the tags (&lt;strong&gt;) is treated like real tags.
  if (/&lt;\/?[a-z][^&]*&gt;/i.test(text) && !/<[a-z]/i.test(text)) text = text.replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  // Repair common typing slips such as "<strongThe text</strong" (missing ">").
  text = text
    .replace(/<(strong|em|b|i|u)(?=[A-Z0-9])/g, "<$1>")
    .replace(/<\/(strong|b|em|i|u|p|li|ul|ol|a)(?=\s|$)/gi, "</$1>")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(DROP_WITH_CONTENT, "")

  text = text.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (tag: string, name: string, attrs: string) => {
    const lower = name.toLowerCase()
    if (!ALLOWED_TAGS.has(lower)) return ""
    if (tag.startsWith("</")) return lower === "br" ? "" : `</${lower}>`
    if (lower === "a") {
      const href = safeHref(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs)?.slice(1).find(Boolean) ?? "")
      return href ? `<a href="${href}" rel="noopener noreferrer">` : "<a>"
    }
    return lower === "br" ? "<br>" : `<${lower}>`
  })

  // Plain typed text: blank line = new paragraph, single line break = <br>.
  if (!BLOCK_TAGS.test(text)) {
    const paragraphs = text
      .split(/\n{2,}/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => `<p>${softBreaks(part)}</p>`)
      .join("")
    return balanceInline(paragraphs)
  }
  return balanceInline(text.replace(/\n/g, " "))
}

/** Plain text version (tags removed) for places like structured data. */
export function plainText(input: string | null | undefined) {
  return decode((input ?? "").replace(/<[^>]*>?/g, " ")).replace(/\s+/g, " ").trim()
}

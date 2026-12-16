import { fill } from "./format"
import type { SiteSettings } from "./types"

const DEFAULT_LABEL = "Enquire on WhatsApp"
const DEFAULT_MESSAGE = "Hello, I would like to enquire about {tour} departing {dates}."

/** Settings for the WhatsApp enquiry buttons. Nothing shows when WordPress has no WhatsApp number and no phone number. */
export function getWhatsapp(contact: SiteSettings["contact"]) {
  const number = (contact.whatsappNumber || contact.phones[0]?.dial || "").replace(/\D/g, "")
  if (!number) return null
  return { number, label: contact.whatsappLabel || DEFAULT_LABEL, message: contact.whatsappMessage || DEFAULT_MESSAGE }
}

export type WhatsappSettings = NonNullable<ReturnType<typeof getWhatsapp>>

export function whatsappLink(whatsapp: WhatsappSettings, tour: string, dates: string) {
  const text = fill(whatsapp.message, { tour: tour || "a tour", dates: dates || "your dates" })
  return `https://wa.me/${whatsapp.number}?text=${encodeURIComponent(text)}`
}

"use client"

import { useEffect } from "react"
import { track } from "../lib/analytics"

function linkType(href: string) {
  if (href.startsWith("tel:")) return "phone"
  if (href.startsWith("mailto:")) return "email"
  if (/wa\.me|whatsapp/i.test(href)) return "whatsapp"
  if (/^https?:\/\//i.test(href) && !href.startsWith(window.location.origin)) return "outbound"
  return "internal"
}

/** Sends a data layer event for every button and call-to-action click, so GA4 can report on them. */
export default function AnalyticsEvents() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = (event.target as Element | null)?.closest("a, button")
      if (!target) return
      const area = target.closest("header") ? "header" : target.closest("footer") ? "footer" : "content"
      const text = (target.textContent || target.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 80)
      if (target instanceof HTMLAnchorElement) {
        const href = target.getAttribute("href") || ""
        const type = linkType(href)
        // Plain internal text links are page views already; only track buttons and contact or outbound links.
        if (type === "internal" && !target.classList.contains("button")) return
        track("cta_click", { link_text: text, link_url: href, link_type: type, click_area: area })
      } else if ((target as HTMLButtonElement).type !== "submit") {
        track("button_click", { button_text: text, click_area: area })
      }
    }
    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [])
  return null
}

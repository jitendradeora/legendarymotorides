"use client"

import { FormEvent, useState } from "react"
import { Icon } from "../icons"
import { SENDING_LABEL, track } from "../lib/analytics"
import type { SiteSettings } from "../lib/types"

export default function Newsletter({ content }: { content: SiteSettings["newsletter"] }) {
  const [message, setMessage] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const email = String(new FormData(form).get("email") || "")
    const info = { form_name: "newsletter" }
    setStatus("sending")
    track("form_submit", info)
    const response = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null)
    if (!response?.ok) {
      setStatus("error")
      setMessage(content.errorMessage)
      track("form_error", info)
      return
    }
    setStatus("sent")
    setMessage(content.successMessage)
    track("generate_lead", info)
    track("form_success", info)
    form.reset()
  }

  return (
    <section className="newsletter" aria-labelledby="newsletter-title">
      <div className="container newsletter-grid">
        <div>
          <p className="eyebrow eyebrow-light"><span />{content.eyebrow}</p>
          <h2 id="newsletter-title">{content.title}</h2>
          <p className="newsletter-copy">{content.copy}</p>
        </div>
        {status === "sent" ? (
          <div className="newsletter-thanks" role="status" aria-live="polite">
            <p className="newsletter-thanks-title">Thank you for subscribing!</p>
            <p className="newsletter-thanks-copy">{content.successMessage || "You are on the list. Watch your inbox for ride news, new tours and offers."}</p>
          </div>
        ) : (
          <form className="newsletter-form" onSubmit={submit}>
            <div className="newsletter-row">
              <label>
                {content.emailLabel}
                <input required type="email" name="email" autoComplete="email" placeholder={content.placeholder} />
              </label>
              <button className="button button-primary" disabled={status === "sending"} type="submit">{status === "sending" ? SENDING_LABEL : <>{content.buttonLabel} <Icon name="arrow" /></>}</button>
            </div>
            <p className={`form-note ${status === "error" ? "form-note-error" : ""}`} role="status">{message || content.defaultNote}</p>
          </form>
        )}
      </div>
    </section>
  )
}

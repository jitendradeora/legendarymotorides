"use client"

import { FormEvent, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Icon } from "../icons"
import { SENDING_LABEL, track } from "../lib/analytics"
import FormSuccess from "./FormSuccess"
import { whatsappLink, type WhatsappSettings } from "../lib/whatsapp"
import type { SiteSettings } from "../lib/types"

export default function JoinTourForm({ form, whatsapp }: { form: SiteSettings["joinForm"]; whatsapp?: WhatsappSettings | null }) {
  const params = useSearchParams()
  const tour = params.get("tour") ?? ""
  const dates = params.get("dates") ?? ""
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")
  const [errorMessage, setErrorMessage] = useState("")

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus("sending")
    const values = Object.fromEntries(new FormData(event.currentTarget).entries())
    const info = { form_name: "join_tour", tour: String(values.tour ?? ""), departure: String(values.dates ?? "") }
    track("form_submit", info)
    const response = await fetch("/api/join-tour", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    }).catch(() => null)
    if (response?.ok) {
      setStatus("sent")
      track("generate_lead", info)
      track("form_success", info)
    } else {
      setStatus("error")
      const result = await response?.json().catch(() => null) as { message?: string } | null
      setErrorMessage(result?.message || form.errorMessage)
      track("form_error", info)
    }
  }

  /** Opens WhatsApp with whatever tour and dates are in the form right now. */
  function openWhatsapp(event: React.MouseEvent<HTMLButtonElement>) {
    if (!whatsapp) return
    const data = new FormData(event.currentTarget.form ?? undefined)
    const info = { form_name: "join_tour", tour: String(data.get("tour") ?? ""), departure: String(data.get("dates") ?? "") }
    track("whatsapp_click", info)
    window.open(whatsappLink(whatsapp, info.tour, info.departure), "_blank", "noopener")
  }

  const note = status === "error" ? errorMessage || form.errorMessage : form.note
  if (status === "sent") return <FormSuccess message={form.successMessage} />

  return (
    <form className="enquiry-form enquiry-form-light" key={`${tour}-${dates}`} onSubmit={submit}>
      <div className="form-row">
        <label>{form.nameLabel}<input required name="name" autoComplete="name" /></label>
        <label>{form.emailLabel}<input required type="email" name="email" autoComplete="email" /></label>
      </div>
      <div className="form-row">
        <label>{form.phoneLabel}<input name="phone" autoComplete="tel" /></label>
        <label>{form.ridersLabel}<input required min="1" type="number" name="riders" defaultValue="1" /></label>
      </div>
      <div className="form-row">
        <label>{form.tourLabel}<input required name="tour" defaultValue={tour} /></label>
        <label>{form.departureLabel}<input required name="dates" defaultValue={dates} /></label>
      </div>
      <label>{form.messageLabel}<textarea name="message" rows={4} /></label>
      <button className="button button-primary form-submit" type="submit" disabled={status === "sending"}>{status === "sending" ? SENDING_LABEL : <>{form.submitLabel} <Icon name="arrow" /></>}</button>
      {whatsapp ? <button className="button form-whatsapp" type="button" onClick={openWhatsapp}>{whatsapp.label}</button> : null}
      <p className="form-note" role="status">{note}</p>
    </form>
  )
}

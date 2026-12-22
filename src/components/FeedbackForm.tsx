"use client"

import { FormEvent, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Icon } from "../icons"
import { SENDING_LABEL } from "../lib/analytics"
import FormSuccess from "./FormSuccess"
import { checkDates, checkPayload, EMAIL_PATTERN, FEEDBACK_COPY as copy, isoToDisplay, type FeedbackQuestion, type FeedbackRating, type InviteState } from "../lib/feedback"

type Invite = { name: string; email: string; questions: FeedbackQuestion[]; ratings: FeedbackRating[] }

/** Today as yyyy-mm-dd in the visitor's own time zone (the latest date a trip can have been taken). */
function today() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
}

export default function FeedbackForm() {
  const token = useSearchParams().get("token") ?? ""
  const [state, setState] = useState<InviteState | "loading" | "sent">(token ? "loading" : "missing")
  const [invite, setInvite] = useState<Invite | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState("")

  useEffect(() => {
    if (!token) return
    let cancelled = false
    fetch(`/api/feedback?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (response) => ({ response, data: (await response.json().catch(() => ({}))) as { state?: InviteState } & Partial<Invite> }))
      .then(({ data }) => {
        if (cancelled) return
        if (data.state === "valid" && data.questions && data.ratings) {
          setInvite({ name: data.name ?? "", email: data.email ?? "", questions: data.questions, ratings: data.ratings })
          setState("valid")
        } else setState(data.state && data.state !== "valid" ? data.state : "error")
      })
      .catch(() => !cancelled && setState("error"))
    return () => { cancelled = true }
  }, [token])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!invite) return
    const form = new FormData(event.currentTarget)
    const text = (key: string) => String(form.get(key) ?? "").trim()
    const from = isoToDisplay(text("date_from"))
    const to = isoToDisplay(text("date_to"))
    const ratings: Record<string, string> = {}
    const remarks: Record<string, string> = {}
    for (const question of invite.questions) {
      const rating = text(`rating_${question.key}`)
      if (rating) ratings[question.key] = rating
      remarks[question.key] = text(`remark_${question.key}`)
    }
    const payload = { token, name: text("name"), email: text("email"), tour: text("tour"), dates: to && to !== from ? `${from} \u2013 ${to}` : from, ratings, remarks, comment: text("comment") }

    const found = checkPayload(payload)
    delete found.token
    delete found.ratings
    if (!EMAIL_PATTERN.test(payload.email)) found.email = copy.required.email
    if (!from) found.dates = copy.required.dates
    else { const dateError = checkDates(payload.dates); if (dateError) found.dates = dateError }
    for (const question of invite.questions) if (!ratings[question.key]) found[`rating_${question.key}`] = copy.required.rating
    setErrors(found)
    if (Object.keys(found).length) { setMessage(copy.fixErrors); document.querySelector<HTMLElement>("[data-invalid='true']")?.focus(); return }

    setSending(true); setMessage("")
    const response = await fetch("/api/feedback", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, website: text("website") }),
    }).catch(() => null)
    const data = (await response?.json().catch(() => ({}))) as { state?: string; errors?: Record<string, string> } | undefined
    setSending(false)
    if (response?.ok && data?.state === "saved") { setState("sent"); return }
    if (data?.state === "invalid_fields" && data.errors) { setErrors(data.errors); setMessage(copy.fixErrors) }
    else if (data?.state === "used" || data?.state === "expired" || data?.state === "invalid") setState(data.state)
    else setMessage(data?.state === "rate_limited" ? copy.rateLimited : copy.error)
  }

  if (state === "loading") return <p className="form-note" role="status">{copy.loading}</p>
  if (state === "sent") return <FormSuccess message={`${copy.successTitle} ${copy.successText}`} />
  if (state !== "valid" || !invite) {
    const messages: Record<string, string> = { missing: copy.missing, invalid: copy.invalid, expired: copy.expired, used: copy.used, rate_limited: copy.rateLimited, error: copy.error }
    const text = messages[state] ?? copy.error
    return <p className="feedback-state" role="status">{text}</p>
  }

  const field = (key: string) => ({ "aria-invalid": errors[key] ? true : undefined, "data-invalid": errors[key] ? "true" : undefined, "aria-describedby": errors[key] ? `err-${key}` : undefined })
  const error = (key: string) => (errors[key] ? <small className="feedback-error" id={`err-${key}`}>{errors[key]}</small> : null)

  return (
    <form className="feedback-form" onSubmit={submit} noValidate>
      <div className="feedback-trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="form-row">
        <label>{copy.name} *<input name="name" defaultValue={invite.name} autoComplete="name" {...field("name")} />{error("name")}</label>
        <label>{copy.email} *<input name="email" type="email" defaultValue={invite.email} autoComplete="email" {...field("email")} />{error("email")}</label>
      </div>
      <label>{copy.tour} *<input name="tour" {...field("tour")} />{error("tour")}<small className="feedback-help">{copy.tourHelp}</small></label>
      <fieldset className="feedback-dates">
        <legend>{copy.datesLegend} *</legend>
        <div className="form-row">
          <label>{copy.dateFrom}<input type="date" name="date_from" max={today()} {...field("dates")} /></label>
          <label>{copy.dateTo}<input type="date" name="date_to" max={today()} /></label>
        </div>
        {error("dates")}
        <small className="feedback-help">{copy.datesHelp}</small>
      </fieldset>

      {invite.questions.map((question, index) => (
        <fieldset className="feedback-question" key={question.key}>
          <legend><span>{String(index + 1).padStart(2, "0")}</span>{question.label} *</legend>
          <div className="feedback-ratings">
            {invite.ratings.map((rating) => (
              <label key={rating.value} className="feedback-rating">
                <input type="radio" name={`rating_${question.key}`} value={rating.value} {...field(`rating_${question.key}`)} /><span>{rating.label}</span>
              </label>
            ))}
          </div>
          {error(`rating_${question.key}`)}
          <label className="feedback-remark">{copy.remark}<textarea name={`remark_${question.key}`} rows={2} maxLength={1000} /></label>
        </fieldset>
      ))}

      <label>{copy.comment} *<textarea name="comment" rows={5} maxLength={3000} {...field("comment")} />{error("comment")}<small className="feedback-help">{copy.commentHelp}</small></label>
      <button className="button button-primary form-submit" type="submit" disabled={sending}>{sending ? SENDING_LABEL : <>{copy.submit} <Icon name="arrow" /></>}</button>
      <p className="form-note" role="status">{message}</p>
    </form>
  )
}

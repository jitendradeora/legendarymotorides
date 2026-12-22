/** Post-trip questionnaire: shared types, wording and checks. The questions and rating choices come from WordPress (the invite response). */

export type FeedbackQuestion = { key: string; label: string }
export type FeedbackRating = { value: string; label: string }
export type InviteState = "valid" | "used" | "expired" | "invalid" | "rate_limited" | "missing" | "error"

export type FeedbackPayload = {
  token: string
  name: string
  email: string
  tour: string
  dates: string
  ratings: Record<string, string>
  remarks: Record<string, string>
  comment: string
}

/** Page wording (the heading words and every message). Kept in one place. */
export const FEEDBACK_COPY = {
  title: "POST-TRIP SATISFACTION QUESTIONNAIRE",
  intro: "Thank you for riding with us. Your answers are private and help us look after the riders who come after you.",
  loading: "Checking your invitation...",
  missing: "Please open the questionnaire from the link in the email we sent you.",
  invalid: "This link is not valid. Please use the link in your email, or contact us and we will send a new one.",
  expired: "This link has expired. Please contact us and we will send you a new one.",
  used: "You have already sent your answers. Thank you!",
  rateLimited: "Too many attempts. Please wait a few minutes and try again.",
  error: "Something went wrong. Please try again in a moment.",
  name: "Your name", email: "Your email", tour: "Tour / destination", tourHelp: "For example: The Grand Ladakh Ride",
  datesLegend: "Travel dates", dateFrom: "From", dateTo: "To (if different)", datesHelp: "Pick the dates of your tour. Past dates only.",
  remark: "Add a note (optional)", comment: "Your final comment", commentHelp: "Anything else you would like to tell us?",
  submit: "Send my feedback", sending: "Sending...",
  successTitle: "Thank you!", successText: "Your feedback has been received. We read every answer.",
  fixErrors: "Please check the highlighted answers.",
  required: { name: "Enter your name.", email: "Enter a valid email address.", tour: "Enter the tour or destination.", dates: "Choose your travel dates.", comment: "Add a final comment.", rating: "Choose a rating." },
} as const

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** yyyy-mm-dd (from a date input) to DD/MM/YYYY. */
export function isoToDisplay(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : ""
}

function parseDisplay(text: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text)
  if (!match) return null
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date.getTime() : null
}

/** "DD/MM/YYYY" or "DD/MM/YYYY - DD/MM/YYYY" (hyphen or en dash), real dates, not in the future. Returns an error message or "". */
export function checkDates(text: string) {
  const parts = text.trim().split(/\s*[-\u2013]\s*/)
  if (!text.trim() || parts.length > 2) return FEEDBACK_COPY.required.dates
  const stamps: number[] = []
  for (const part of parts) {
    const stamp = parseDisplay(part)
    if (stamp === null) return "Enter real dates as DD/MM/YYYY."
    if (stamp > Date.now()) return "Travel dates must be in the past."
    stamps.push(stamp)
  }
  if (stamps.length === 2 && stamps[1] < stamps[0]) return "The end date must be after the start date."
  return ""
}

/** What the server can check without knowing the question list: it is checked again by WordPress. Returns field errors. */
export function checkPayload(input: Partial<FeedbackPayload>) {
  const errors: Record<string, string> = {}
  const text = (value: unknown) => String(value ?? "").trim()
  if (!text(input.name) || text(input.name).length > 120) errors.name = FEEDBACK_COPY.required.name
  if (!EMAIL_PATTERN.test(text(input.email))) errors.email = FEEDBACK_COPY.required.email
  if (!text(input.tour) || text(input.tour).length > 200) errors.tour = FEEDBACK_COPY.required.tour
  const dateError = checkDates(text(input.dates))
  if (dateError) errors.dates = dateError
  if (!text(input.comment) || text(input.comment).length > 3000) errors.comment = FEEDBACK_COPY.required.comment
  if (!/^[a-f0-9]{64}$/.test(text(input.token))) errors.token = "invalid"
  const ratings = input.ratings && typeof input.ratings === "object" ? input.ratings : {}
  if (Object.keys(ratings).length === 0) errors.ratings = FEEDBACK_COPY.required.rating
  return errors
}

import { NextRequest, NextResponse } from "next/server"
import { getSettings } from "@/lib/api"
import { submitContactForm } from "@/lib/wp"

const BREVO_CONTACTS_URL = "https://api.brevo.com/v3/contacts"

/** Server-only: BREVO_API_KEY must never be exposed to the browser. */
function brevoConfig() {
  const key = (process.env.BREVO_API_KEY || "").trim()
  if (!key || key === "replace-me") return null
  const listId = Number.parseInt(process.env.BREVO_LIST_ID || "", 10)
  return { key, listIds: Number.isInteger(listId) && listId > 0 ? [listId] : [] }
}

async function addToBrevo(config: NonNullable<ReturnType<typeof brevoConfig>>, email: string) {
  const response = await fetch(BREVO_CONTACTS_URL, {
    method: "POST",
    headers: { "api-key": config.key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ email, listIds: config.listIds, updateEnabled: true }),
    cache: "no-store",
  })
  if (response.ok) return true
  // An address that is already in Brevo is still a successful signup for the visitor.
  const detail = (await response.json().catch(() => null)) as { code?: string } | null
  return detail?.code === "duplicate_parameter"
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { email?: string } | null
  const email = body?.email?.trim() ?? ""
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ message: "Enter a valid email address." }, { status: 400 })
  }

  try {
    const brevo = brevoConfig()
    if (brevo) {
      const saved = await addToBrevo(brevo, email)
      if (!saved) return NextResponse.json({ ok: false, message: "Unable to subscribe right now." }, { status: 502 })
      return NextResponse.json({ ok: true })
    }

    // No Brevo key configured: keep the previous Contact Form 7 behaviour.
    const settings = await getSettings()
    const result = await submitContactForm(settings.forms?.newsletterFormId, { email })
    return NextResponse.json({ ok: result.ok, message: result.message }, { status: result.ok ? 200 : 502 })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to subscribe right now."
    return NextResponse.json({ ok: false, message }, { status: 502 })
  }
}

import { NextRequest, NextResponse } from "next/server"
import { checkPayload } from "@/lib/feedback"
import { wordpressUrl } from "@/lib/wp"

/**
 * Private post-trip questionnaire. The browser talks only to this route; this route talks to WordPress with the shared
 * server-only secret (REVALIDATE_SECRET, the same one the cache refresh uses). The secret never reaches the browser.
 */

const hits = new Map<string, number[]>()

/** Small per-address limit kept in memory (resets when the server restarts; WordPress also limits). */
function limited(bucket: string, ip: string, max: number, windowMs: number) {
  const key = `${bucket}:${ip}`
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs)
  if (recent.length >= max) {
    hits.set(key, recent)
    return true
  }
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) for (const [k, times] of hits) if (!times.some((time) => now - time < windowMs)) hits.delete(k)
  return false
}

function clientIp(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown"
}

function secret() {
  const value = process.env.REVALIDATE_SECRET
  return value && value !== "replace-me" ? value : ""
}

async function callWordPress(path: string, ip: string, init?: RequestInit) {
  return fetch(`${wordpressUrl()}/wp-json/lmr/v1/${path}`, {
    ...init,
    cache: "no-store",
    headers: { "Content-Type": "application/json", Accept: "application/json", "x-lmr-secret": secret(), "x-lmr-client-ip": ip },
  })
}

const noStore = { "Cache-Control": "no-store" }

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? ""
  const ip = clientIp(request)
  if (!/^[a-f0-9]{64}$/.test(token)) return NextResponse.json({ state: "invalid" }, { status: 403, headers: noStore })
  if (limited("invite", ip, 30, 10 * 60_000)) return NextResponse.json({ state: "rate_limited" }, { status: 429, headers: noStore })
  if (!secret()) return NextResponse.json({ state: "error" }, { status: 503, headers: noStore })
  try {
    const response = await callWordPress(`feedback-invite?token=${token}`, ip)
    const data = (await response.json().catch(() => ({}))) as { state?: string }
    return NextResponse.json(data.state ? data : { state: "error" }, { status: response.ok ? 200 : response.status, headers: noStore })
  } catch {
    return NextResponse.json({ state: "error" }, { status: 502, headers: noStore })
  }
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request)
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return NextResponse.json({ state: "error", message: "Invalid request." }, { status: 400, headers: noStore })

  // Hidden trap field: real visitors never fill it. Pretend it worked so a bot learns nothing.
  if (String(body.website ?? "").trim() !== "") return NextResponse.json({ state: "saved" }, { status: 201, headers: noStore })

  if (limited("submit", ip, 5, 10 * 60_000)) return NextResponse.json({ state: "rate_limited" }, { status: 429, headers: noStore })
  const errors = checkPayload(body)
  if (errors.token) return NextResponse.json({ state: "invalid" }, { status: 403, headers: noStore })
  if (Object.keys(errors).length) return NextResponse.json({ state: "invalid_fields", errors }, { status: 422, headers: noStore })
  if (!secret()) return NextResponse.json({ state: "error" }, { status: 503, headers: noStore })

  const { website: _trap, ...payload } = body
  void _trap
  try {
    const response = await callWordPress("feedback", ip, { method: "POST", body: JSON.stringify(payload) })
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>
    return NextResponse.json(Object.keys(data).length ? data : { state: "error" }, { status: response.status, headers: noStore })
  } catch {
    return NextResponse.json({ state: "error" }, { status: 502, headers: noStore })
  }
}

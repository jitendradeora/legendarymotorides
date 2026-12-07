/** Google Tag Manager data layer events. In GTM, create a Custom Event trigger per name below and a GA4 event tag for each. */
type EventParams = Record<string, string | number | boolean | undefined>

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[]
  }
}

export function track(event: string, params: EventParams = {}) {
  if (typeof window === "undefined") return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event, ...params })
}

/** Label shown on a form button while the request is in flight. */
export const SENDING_LABEL = "Sending..."

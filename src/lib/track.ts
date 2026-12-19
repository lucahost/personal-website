/**
 * Best-effort, fire-and-forget first-party telemetry.
 *
 * Two kinds of signal:
 *   - `trackCommand` — the terminal easter-egg input
 *   - `trackEvent`   — interaction events (cv_download, social_click, email_click)
 *
 * Both POST to a rate-limited proxy on the VPS (which forwards to SigNoz). The
 * endpoint is configured via `VITE_TRACK_ENDPOINT`; when unset (e.g. local dev)
 * this is a no-op. No PII is collected intentionally: the payload is the
 * command/event name + an optional label, the current path, and the referrer
 * (stripped to origin + pathname). Terminal commands are user-typed free text,
 * so they could contain anything the visitor chooses to enter.
 *
 * Real abuse protection lives in the proxy (per-IP rate limiting, payload caps);
 * the guards here only stop a single well-behaved client from spamming. A signal
 * that comes inside the minimum interval waits for it rather than being dropped,
 * one at a time, so an event a command causes (the terminal's `cv` sends the
 * command, then `cv_download`) reaches the proxy too. The
 * request is `text/plain` so it stays a CORS "simple request" (no preflight);
 * the proxy parses the body as JSON.
 *
 * @module lib/track
 */

const ENDPOINT = import.meta.env.VITE_TRACK_ENDPOINT as string | undefined

/** Hard cap on signals per page session */
const SESSION_CAP = 30
/** Minimum gap between sends from this client */
const MIN_INTERVAL_MS = 500
/** Max characters forwarded per field (defence in depth; the proxy caps too) */
const MAX_LEN = 120

let sessionSent = 0
let lastSent = 0
/** A signal that came inside the interval, waiting for it to pass; at most one */
let pending: { body: string, timer: ReturnType<typeof setTimeout> } | undefined

/** Referrer reduced to origin + pathname — query/fragment may carry tokens. */
function safeReferrer(): string | undefined {
  if (!document.referrer)
    return undefined
  try {
    const url = new URL(document.referrer)
    return url.origin + url.pathname
  }
  catch {
    return undefined
  }
}

function deliver(body: string): void {
  if (!ENDPOINT)
    return
  sessionSent += 1
  lastSent = Date.now()

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain;charset=UTF-8' }))
    }
    else {
      void fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body,
        keepalive: true,
        mode: 'cors',
      }).catch(() => {})
    }
  }
  catch {
    // Telemetry must never throw into the UI.
  }
}

/** Send the waiting signal now: when its interval has passed, or when the page is left */
function flushPending(): void {
  if (!pending)
    return
  const { body, timer } = pending
  clearTimeout(timer)
  pending = undefined
  deliver(body)
}

function send(payload: Record<string, string>): void {
  if (!ENDPOINT)
    return

  // A waiting signal counts against the cap already
  if (sessionSent + (pending ? 1 : 0) >= SESSION_CAP)
    return

  // Stamped now, when it happened, even if it waits
  const body = JSON.stringify({
    ...payload,
    path: window.location.pathname,
    ref: safeReferrer(),
    ts: new Date().toISOString(),
  })

  const wait = lastSent + MIN_INTERVAL_MS - Date.now()
  if (wait <= 0 && !pending) {
    deliver(body)
    return
  }

  // Inside the interval: this one waits for it; any further one is dropped, as before.
  if (!pending) {
    pending = {
      body,
      timer: setTimeout(flushPending, Math.max(wait, 0)),
    }
  }
}

// sendBeacon is made for pages being left: a waiting signal goes out then rather than never
if (ENDPOINT && typeof window !== 'undefined')
  window.addEventListener('pagehide', flushPending)

/**
 * Record a terminal command. Safe to call unconditionally — it silently
 * no-ops when unconfigured, rate-limited, or on any error.
 */
export function trackCommand(raw: string): void {
  const command = raw.trim().slice(0, MAX_LEN)
  if (command)
    send({ command })
}

/**
 * Record an interaction event (e.g. `cv_download`, `social_click`, `email_click`)
 * with an optional label (e.g. which link). Same no-op/guarantee as trackCommand.
 */
export function trackEvent(name: string, label?: string): void {
  const event = name.trim().slice(0, MAX_LEN)
  if (!event)
    return
  send(label
    ? {
        event,
        label: label.slice(0, MAX_LEN),
      }
    : { event })
}

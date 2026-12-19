/**
 * The terminal prompt (components/Terminal.astro). Every entry is recorded (best-effort, via the
 * rate-limited proxy), then answered by the SPA's own commands (src/lib/terminal.ts). The section
 * is hidden in the HTML and shown here once the prompt works, so without JavaScript there is none.
 * @module site/client/terminal
 */

import { MAX_COMMAND_LENGTH, runCommand } from '../../src/lib/terminal'
import { trackCommand, trackEvent } from '../../src/lib/track'

const section = document.querySelector<HTMLElement>('[data-terminal-section]')
const prompt = section?.querySelector<HTMLElement>('[data-terminal]')
const input = prompt?.querySelector<HTMLInputElement>('input')
const log = prompt?.querySelector<HTMLElement>('[data-terminal-log]')
const hint = prompt?.querySelector<HTMLElement>('[data-terminal-hint]')

/** A line of the log, built with textContent: what the visitor typed is never parsed as HTML */
function line(sigil: string, text: string, className?: string): HTMLParagraphElement {
  const p = document.createElement('p')
  if (className)
    p.className = className
  const mark = document.createElement('span')
  mark.className = 'prompt-sigil'
  mark.setAttribute('aria-hidden', 'true')
  mark.textContent = sigil
  p.append(mark, ` ${text}`)
  return p
}

if (section && prompt && input && log && hint) {
  // The input is as wide as its text (CSSOM, which the CSP doesn't govern), so the caret follows it
  const fit = () => {
    input.style.width = `${input.value.length}ch`
    hint.hidden = input.value !== ''
  }

  prompt.addEventListener('click', () => input.focus())

  input.addEventListener('input', () => {
    if (input.value.length > MAX_COMMAND_LENGTH)
      input.value = input.value.slice(0, MAX_COMMAND_LENGTH)
    fit()
  })

  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing)
      return

    event.preventDefault()
    const cmd = input.value.trim()
    if (!cmd)
      return

    // Record everything that's typed: commands are opt-in, the telemetry isn't.
    trackCommand(input.value)

    const result = runCommand(cmd)
    log.replaceChildren(line('~$', cmd, 'prompt-echo'), line('→', result.reply))
    if (result.event)
      trackEvent(result.event, 'terminal')
    if (result.open)
      window.open(result.open, '_blank', 'noopener,noreferrer')

    input.value = ''
    fit()
  })

  fit()
  section.hidden = false
}

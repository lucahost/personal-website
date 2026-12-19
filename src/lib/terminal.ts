/**
 * The terminal prompt's commands, shared by the SPA (components/home/TerminalEasterEgg.tsx) and
 * the new site (site/client/terminal.ts). `help` lists the commands so the rickroll is
 * discoverable but opt-in; unknown input gets a cheeky reply rather than an ambush redirect.
 * @module lib/terminal
 */

import { CV_URL } from '../constants/cv'

const RICKROLL_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'

/** Longest input the prompt accepts (the telemetry proxy caps at the same length) */
export const MAX_COMMAND_LENGTH = 120

export interface CommandResult {
  reply: string
  /** URL to open in a new tab, if any */
  open?: string
  /** Interaction event to record, if any */
  event?: string
}

export function runCommand(raw: string): CommandResult {
  switch (raw.toLowerCase()) {
    case 'help':
      return { reply: 'commands: help · whoami · cv · dare' }
    case 'whoami':
      return { reply: 'a curious visitor with good taste 👋' }
    case 'cv':
    case 'resume':
      return { reply: 'opening cv… 📄', open: CV_URL, event: 'cv_download' }
    case 'dare':
    case 'rickroll': // og keyword still works, just not advertised
      return { reply: 'rolling the dice… 🎲', open: RICKROLL_URL }
    default:
      return { reply: `command not found: ${raw}. try "help".` }
  }
}

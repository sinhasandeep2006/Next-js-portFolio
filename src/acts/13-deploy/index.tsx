'use client'
import { useMemo } from 'react'
import { ActShell } from '@/acts/ActShell'
import { ActSplit } from '@/ui/ActSplit'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'
import { scripts, healthStatus } from '@/content/content'
import { scrubTo } from '@/ui/terminal/runtime'
import { TerminalLines } from '@/ui/terminal/TerminalLines'
import { useSelfClock } from '@/ui/useSelfClock'

/**
 * Where the session stops advancing, in ms.
 *
 * Comfortably past the script's own length (~10s including the dwell on the
 * failed build), so the clock parks on the ONLINE state instead of counting
 * forever behind a finished terminal.
 */
const SCRIPT_MS = 20_000

export function Act13Deploy() {
  const p = useActProgress('13-deploy')
  // The act's beats start here, just past the heading's own entrance.
  const START = 0.15
  // The session runs itself once the reader arrives. Scrubbing a terminal with
  // the scroll wheel makes the reader type the commands, and the build only
  // fails convincingly if it fails on its own schedule rather than whenever
  // someone happens to stop scrolling.
  const armed = p > START * 0.8 && p < 0.98
  const elapsed = useSelfClock(armed, SCRIPT_MS)
  const state = useMemo(() => scrubTo(scripts.deploy, elapsed), [elapsed])

  // The terminal is a fixed-height window; once the log outgrows it the view
  // follows the tail, which is what a real terminal does.
  const VISIBLE = 16
  const lines = state.lines.slice(-VISIBLE)
  const online = state.done

  return (
    <ActShell actId="13-deploy" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">

        <ActSplit
          eyebrow="ship it"
          serif="FROM LOCAL"
          grotesk="TO LIVE"
          sub="One build fails. That is what deploying looks like."
          progress={p}
        >
          <div>
            <div
              className="border bg-ramp-0/85 backdrop-blur-sm transition-colors duration-500"
              style={{
                borderColor: state.failed
                  ? 'var(--color-accent-magenta)'
                  : online
                    ? 'var(--color-accent-mint)'
                    : 'var(--color-ramp-2)',
              }}
            >
              <div className="flex items-center gap-2 border-b border-ramp-2 px-4 py-2.5">
                <span className="h-2 w-2 rounded-full bg-ramp-3" />
                <span className="h-2 w-2 rounded-full bg-ramp-3" />
                <span className="h-2 w-2 rounded-full bg-ramp-3" />
                <span className="ml-3 font-mono text-[10px] tracking-[0.18em] text-ramp-5">
                  sandeep@deploy — bash
                </span>
              </div>

              <div className="h-[min(38vh,26rem)] overflow-hidden p-5 font-mono text-code leading-[1.75] sm:h-[min(46vh,26rem)]">
                <TerminalLines lines={lines} cursor={!online} />
              </div>
            </div>

            {/* Health only reports once the script has genuinely finished. */}
            <ul className="mt-6 grid gap-px bg-ramp-2 sm:grid-cols-3">
              {healthStatus.map((row) => (
                <li
                  key={row.label}
                  className="flex items-center justify-between bg-ramp-0 px-5 py-4"
                >
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-ramp-5">
                    {row.label}
                  </span>
                  <span
                    className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] transition-colors duration-700"
                    style={{
                      color: online ? 'var(--color-accent-mint)' : 'var(--color-ramp-3)',
                    }}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${online ? 'animate-[breathe_2.4s_ease-in-out_infinite]' : ''}`}
                      style={{
                        background: online
                          ? 'var(--color-accent-mint)'
                          : 'var(--color-ramp-3)',
                      }}
                    />
                    {online ? row.status : 'PENDING'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </ActSplit>
      </div>
    </ActShell>
  )
}

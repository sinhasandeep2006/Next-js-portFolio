'use client'
import { useMemo, useState } from 'react'
import { projectScripts } from '@/content/content'
import type { Project } from '@/content/types'
import { scrubTo, type Line } from '@/ui/terminal/runtime'
import { TerminalLines } from '@/ui/terminal/TerminalLines'
import { useSelfClock } from '@/ui/useSelfClock'

type Mode = 'idle' | 'deploy' | 'error'

/** Past the end of either script, so the clock parks instead of ticking forever. */
const CAP_MS = 30_000
const VISIBLE = 14

/**
 * A card's deploy terminal.
 *
 * START runs the dummy deploy; a beat after it succeeds the terminal offers the
 * live link, or plays the project's video when there is no link. CANCEL stops
 * a run where it stands. ERROR LOG replays a failed build's log.
 */
export function ProjectTerminal({ project }: { project: Project }) {
  const scripts = useMemo(() => projectScripts(project), [project])
  const [mode, setMode] = useState<Mode>('idle')
  /** Output frozen at the moment of cancel; null while nothing is cancelled. */
  const [cancelled, setCancelled] = useState<Line[] | null>(null)

  const running = mode !== 'idle' && cancelled === null
  const elapsed = useSelfClock(running, CAP_MS)
  const state = useMemo(
    () => (mode === 'idle' ? null : scrubTo(scripts[mode], elapsed, 900)),
    [mode, scripts, elapsed],
  )

  const deployed = mode === 'deploy' && cancelled === null && !!state?.done
  const busy = running && !state?.done

  const lines: Line[] = cancelled
    ? [...cancelled, { kind: 'fail', text: '^C  cancelled by user' }]
    : (state?.lines ?? [])

  const start = () => {
    setCancelled(null)
    // Toggle through idle so the self clock restarts from zero on a re-run.
    setMode('idle')
    requestAnimationFrame(() => setMode('deploy'))
  }
  const showErrors = () => {
    setCancelled(null)
    setMode('idle')
    requestAnimationFrame(() => setMode('error'))
  }
  const cancel = () => {
    if (busy && state) setCancelled(state.lines)
    else {
      setCancelled(null)
      setMode('idle')
    }
  }

  const border = cancelled
    ? 'var(--color-accent-magenta)'
    : deployed
      ? 'var(--color-accent-mint)'
      : mode === 'error'
        ? 'var(--color-accent-amber)'
        : 'var(--color-ramp-2)'

  return (
    <div
      className="flex h-full min-h-[22rem] flex-col border bg-ramp-0/90 transition-colors duration-500"
      style={{ borderColor: border }}
    >
      <div className="flex items-center gap-2 border-b border-ramp-2 px-4 py-2.5">
        <span className="h-2 w-2 rounded-full bg-ramp-3" />
        <span className="h-2 w-2 rounded-full bg-ramp-3" />
        <span className="h-2 w-2 rounded-full bg-ramp-3" />
        <span className="ml-3 truncate font-mono text-[10px] tracking-[0.18em] text-ramp-5">
          sandeep@deploy — {project.name.toLowerCase()}
        </span>
      </div>

      <div
        className="min-h-0 flex-1 overflow-hidden p-4 font-mono text-[11.5px] leading-[1.75]"
        aria-live="polite"
      >
        {mode === 'idle' ? (
          <>
            <p className="text-ramp-5">$ ready — press START to deploy</p>
            <TerminalLines lines={[]} cursor />
          </>
        ) : (
          <TerminalLines lines={lines.slice(deployed ? -6 : -VISIBLE)} cursor={busy} />
        )}

        {deployed &&
          (project.liveUrl ? (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              data-cursor="view"
              className="mt-2 inline-block text-accent-cyan underline underline-offset-4 hover:text-ramp-8"
            >
              → click to view
            </a>
          ) : project.video ? (
            <video
              className="mt-3 aspect-video w-full border border-ramp-2 object-cover"
              src={project.video}
              autoPlay
              muted
              loop
              playsInline
              controls
            />
          ) : (
            <p className="mt-2 text-ramp-5">→ preview coming soon</p>
          ))}
      </div>

      <div className="grid grid-cols-3 gap-px border-t border-ramp-2 bg-ramp-2 font-mono text-[10px] uppercase tracking-[0.2em]">
        <button
          type="button"
          onClick={start}
          disabled={busy && mode === 'deploy'}
          className="bg-ramp-0 py-3 text-accent-mint transition-colors hover:bg-ramp-1 disabled:text-ramp-3"
        >
          Start
        </button>
        <button
          type="button"
          onClick={cancel}
          disabled={mode === 'idle'}
          className="bg-ramp-0 py-3 text-ramp-7 transition-colors hover:bg-ramp-1 disabled:text-ramp-3"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={showErrors}
          className="bg-ramp-0 py-3 text-accent-magenta transition-colors hover:bg-ramp-1"
        >
          Error log
        </button>
      </div>
    </div>
  )
}

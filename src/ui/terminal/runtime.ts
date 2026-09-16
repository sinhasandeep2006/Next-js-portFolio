export type Step =
  | { t: 'cmd'; text: string }
  | { t: 'out'; lines: string[]; speed?: number }
  | { t: 'progress'; label: string; ms: number }
  | { t: 'ok'; text: string }
  | { t: 'fail'; text: string }
  | { t: 'wait'; ms: number }
  | { t: 'prompt'; field: string }

export type Line = {
  text: string
  kind: 'cmd' | 'out' | 'ok' | 'fail' | 'progress'
  pct?: number
}

export type RunnerState = {
  lines: Line[]
  done: boolean
  /** Field name the runner is blocked on, or null. */
  awaiting: string | null
  failed: boolean
}

export type Runner = {
  advance(dtMs: number): RunnerState
  submit(value: string): void
  retry(): void
  reset(): void
  state(): RunnerState
}

/** Default dwell per emitted output line, in ms. */
const LINE_MS = 220
/** Dwell after a command line before its output begins. */
const CMD_MS = 320

/**
 * A deterministic, caller-driven script runner.
 *
 * It owns no timers: the caller advances it by a delta, which is what lets the
 * deploy terminal be stepped by scroll position while the contact terminal is
 * stepped by a rAF loop, from one implementation.
 */
export function createRunner(script: readonly Step[]): Runner {
  let idx = 0
  let elapsed = 0
  let lines: Line[] = []
  let awaiting: string | null = null
  let failed = false
  let done = script.length === 0

  /** Per-step emission counters for multi-line `out` steps. */
  let emitted: Record<number, number> = {}

  const state = (): RunnerState => ({ lines: [...lines], done, awaiting, failed })

  const finishStep = () => {
    idx += 1
    elapsed = 0
    if (idx >= script.length) done = true
  }

  function advance(dtMs: number): RunnerState {
    if (done || failed || awaiting !== null) return state()
    elapsed += dtMs

    // A single advance may cross several short steps, so loop until the budget
    // for this frame is spent or the runner blocks.
    for (;;) {
      if (done || failed || awaiting !== null) break
      const step = script[idx]
      if (!step) {
        done = true
        break
      }

      switch (step.t) {
        case 'cmd': {
          if (elapsed < CMD_MS) return state()
          lines.push({ kind: 'cmd', text: step.text })
          finishStep()
          continue
        }
        case 'out': {
          const per = step.speed ?? LINE_MS
          const shown = Math.min(step.lines.length, Math.floor(elapsed / per))
          const already = emitted[idx] ?? 0
          if (shown > already) {
            for (let i = already; i < shown; i++) {
              lines.push({ kind: 'out', text: step.lines[i] })
            }
            emitted[idx] = shown
          }
          if (shown < step.lines.length) return state()
          finishStep()
          continue
        }
        case 'progress': {
          const pct = step.ms <= 0 ? 1 : Math.min(1, elapsed / step.ms)
          const last = lines.at(-1)
          if (last && last.kind === 'progress' && last.text === step.label) {
            last.pct = pct
          } else {
            lines.push({ kind: 'progress', text: step.label, pct })
          }
          if (pct < 1) return state()
          finishStep()
          continue
        }
        case 'ok': {
          if (elapsed < LINE_MS) return state()
          lines.push({ kind: 'ok', text: step.text })
          finishStep()
          continue
        }
        case 'fail': {
          if (elapsed >= LINE_MS) {
            lines.push({ kind: 'fail', text: step.text })
            failed = true
          }
          return state()
        }
        case 'wait': {
          if (elapsed < step.ms) return state()
          finishStep()
          continue
        }
        case 'prompt': {
          awaiting = step.field
          return state()
        }
      }
    }
    return state()
  }

  function submit(value: string) {
    if (awaiting === null) return
    lines.push({ kind: 'cmd', text: `${awaiting} > ${value}` })
    awaiting = null
    finishStep()
  }

  /** Clears the failure and resumes at the step after the one that failed. */
  function retry() {
    if (!failed) return
    failed = false
    finishStep()
  }

  function reset() {
    idx = 0
    elapsed = 0
    lines = []
    awaiting = null
    failed = false
    done = script.length === 0
    emitted = {}
  }

  return { advance, submit, retry, reset, state }
}

/**
 * Replays a script from the beginning up to `ms` and returns the state there.
 *
 * The deploy terminal is driven by scroll position, which can move backwards,
 * so it cannot simply accumulate deltas into a live runner — scrubbing up the
 * page has to un-print lines. Replaying from zero makes the output a pure
 * function of scroll position, and these scripts are short enough that the
 * cost is irrelevant next to correctness.
 *
 * A failed step blocks the runner until it is retried; `retryAfterMs` is how
 * long the failure is left on screen before the retry fires, so the reader has
 * time to see that the build broke.
 */
export function scrubTo(
  script: readonly Step[],
  ms: number,
  retryAfterMs = 1200,
): RunnerState {
  const runner = createRunner(script)
  // Coarse on purpose. The runner accumulates elapsed time internally and its
  // own loop catches up across several steps, so a bigger step changes nothing
  // about the output — but this runs on every scroll frame, and each advance()
  // copies the whole line buffer, so halving the iteration count halves the
  // per-frame cost.
  const STEP_MS = 250
  let t = 0
  let failedAt: number | null = null

  while (t < ms) {
    const s = runner.advance(STEP_MS)
    t += STEP_MS

    if (s.failed) {
      if (failedAt === null) failedAt = t
      if (t - failedAt >= retryAfterMs) {
        runner.retry()
        failedAt = null
      }
      continue
    }
    // A prompt blocks on input that scroll cannot supply, and a finished
    // script has nowhere left to go.
    if (s.done || s.awaiting !== null) break
  }
  return runner.state()
}

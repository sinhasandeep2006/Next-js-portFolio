import { describe, it, expect } from 'vitest'
import { createRunner, scrubTo, type Step } from './runtime'

const simple: Step[] = [
  { t: 'cmd', text: '$ npm install' },
  { t: 'out', lines: ['Resolving dependencies...'] },
  { t: 'ok', text: '428 packages installed' },
]

/** Advance in 16ms frames until the runner finishes, fails, or blocks. */
const runToEnd = (r: ReturnType<typeof createRunner>, budgetMs = 60_000) => {
  let t = 0
  while (t < budgetMs) {
    const s = r.state()
    if (s.done || s.failed || s.awaiting) break
    r.advance(16)
    t += 16
  }
  return r.state()
}

describe('terminal runtime', () => {
  it('starts empty and not done', () => {
    const r = createRunner(simple)
    expect(r.state().lines).toEqual([])
    expect(r.state().done).toBe(false)
  })

  it('emits the command line first', () => {
    const r = createRunner(simple)
    r.advance(400)
    expect(r.state().lines[0]).toMatchObject({ kind: 'cmd', text: '$ npm install' })
  })

  it('emits every line in order and finishes', () => {
    const s = runToEnd(createRunner(simple))
    expect(s.done).toBe(true)
    expect(s.lines.map((l) => l.kind)).toEqual(['cmd', 'out', 'ok'])
  })

  it('is deterministic — identical deltas produce identical output', () => {
    expect(runToEnd(createRunner(simple)).lines).toEqual(
      runToEnd(createRunner(simple)).lines,
    )
  })

  it('emits multi-line output one line at a time, without duplicates', () => {
    const r = createRunner([{ t: 'out', lines: ['a', 'b', 'c'] }])
    const s = runToEnd(r)
    expect(s.lines.map((l) => l.text)).toEqual(['a', 'b', 'c'])
  })

  it('holds for the duration of a wait step', () => {
    const r = createRunner([{ t: 'wait', ms: 500 }, { t: 'ok', text: 'done' }])
    r.advance(100)
    expect(r.state().lines).toHaveLength(0)
    runToEnd(r)
    expect(r.state().lines).toHaveLength(1)
  })

  it('reports progress percentage while a progress step runs', () => {
    const r = createRunner([{ t: 'progress', label: 'Uploading', ms: 1000 }])
    r.advance(500)
    const line = r.state().lines.at(-1)!
    expect(line.kind).toBe('progress')
    expect(line.pct).toBeGreaterThan(0.3)
    expect(line.pct).toBeLessThan(0.7)
  })

  it('reaches exactly 100% and completes a progress step', () => {
    const r = createRunner([{ t: 'progress', label: 'Uploading', ms: 1000 }])
    const s = runToEnd(r)
    expect(s.lines.at(-1)!.pct).toBe(1)
    expect(s.done).toBe(true)
  })

  it('keeps a progress step to a single line rather than one per frame', () => {
    const r = createRunner([{ t: 'progress', label: 'Uploading', ms: 1000 }])
    runToEnd(r)
    expect(r.state().lines.filter((l) => l.kind === 'progress')).toHaveLength(1)
  })

  it('stops at a fail step and marks the run failed', () => {
    const r = createRunner([
      { t: 'cmd', text: '$ npm run build' },
      { t: 'fail', text: 'BUILD FAILED' },
      { t: 'ok', text: 'never reached' },
    ])
    const s = runToEnd(r)
    expect(s.failed).toBe(true)
    expect(s.done).toBe(false)
    expect(s.lines.map((l) => l.text)).not.toContain('never reached')
  })

  it('emits the failure line exactly once even if advanced again', () => {
    const r = createRunner([{ t: 'fail', text: 'BUILD FAILED' }])
    runToEnd(r)
    r.advance(1000)
    r.advance(1000)
    expect(r.state().lines.filter((l) => l.kind === 'fail')).toHaveLength(1)
  })

  it('continues past the failure on retry', () => {
    const r = createRunner([
      { t: 'fail', text: 'BUILD FAILED' },
      { t: 'ok', text: 'recovered' },
    ])
    runToEnd(r)
    expect(r.state().failed).toBe(true)
    r.retry()
    expect(r.state().failed).toBe(false)
    const s = runToEnd(r)
    expect(s.done).toBe(true)
    expect(s.lines.map((l) => l.text)).toContain('recovered')
  })

  it('ignores retry when nothing has failed', () => {
    const r = createRunner(simple)
    r.retry()
    expect(r.state().lines).toEqual([])
  })

  it('blocks on a prompt step until submit is called', () => {
    const r = createRunner([
      { t: 'prompt', field: 'NAME' },
      { t: 'ok', text: 'MESSAGE TRANSMITTED' },
    ])
    runToEnd(r)
    expect(r.state().awaiting).toBe('NAME')
    expect(r.state().done).toBe(false)
    r.submit('Sandeep')
    expect(r.state().awaiting).toBeNull()
    expect(runToEnd(r).done).toBe(true)
  })

  it('echoes the submitted value into the transcript', () => {
    const r = createRunner([{ t: 'prompt', field: 'NAME' }])
    runToEnd(r)
    r.submit('Sandeep')
    expect(r.state().lines.some((l) => l.text.includes('Sandeep'))).toBe(true)
  })

  it('walks a sequence of prompts one at a time', () => {
    const r = createRunner([
      { t: 'prompt', field: 'NAME' },
      { t: 'prompt', field: 'EMAIL' },
    ])
    runToEnd(r)
    expect(r.state().awaiting).toBe('NAME')
    r.submit('a')
    runToEnd(r)
    expect(r.state().awaiting).toBe('EMAIL')
  })

  it('ignores submit when not awaiting input', () => {
    const r = createRunner(simple)
    r.submit('stray')
    expect(r.state().lines).toEqual([])
  })

  it('resets to an empty transcript', () => {
    const r = createRunner(simple)
    runToEnd(r)
    r.reset()
    expect(r.state()).toMatchObject({
      lines: [],
      done: false,
      failed: false,
      awaiting: null,
    })
  })

  it('replays identically after a reset', () => {
    const r = createRunner(simple)
    const first = runToEnd(r).lines
    r.reset()
    expect(runToEnd(r).lines).toEqual(first)
  })

  it('handles an empty script by completing immediately', () => {
    const r = createRunner([])
    r.advance(16)
    expect(r.state().done).toBe(true)
  })

  it('does not mutate caller state through the returned lines array', () => {
    const r = createRunner(simple)
    runToEnd(r)
    r.state().lines.push({ kind: 'ok', text: 'injected' })
    expect(r.state().lines.map((l) => l.text)).not.toContain('injected')
  })
})

describe('scrubTo', () => {
  const script: Step[] = [
    { t: 'cmd', text: '$ build' },
    { t: 'fail', text: 'BUILD FAILED' },
    { t: 'cmd', text: '$ build' },
    { t: 'ok', text: 'done' },
  ]

  it('is a pure function of time: the same ms yields the same lines', () => {
    expect(scrubTo(script, 2000).lines).toEqual(scrubTo(script, 2000).lines)
  })

  it('shows fewer lines earlier and more later', () => {
    expect(scrubTo(script, 200).lines.length).toBeLessThan(scrubTo(script, 6000).lines.length)
  })

  it('leaves the failure on screen before retrying', () => {
    const early = scrubTo(script, 900, 1200)
    expect(early.failed).toBe(true)
    expect(early.lines.at(-1)?.kind).toBe('fail')
  })

  it('gets past the failure and completes once given enough time', () => {
    const late = scrubTo(script, 10_000, 1200)
    expect(late.failed).toBe(false)
    expect(late.lines.some((l) => l.kind === 'ok')).toBe(true)
  })

  it('stops at a prompt rather than spinning to the time limit', () => {
    const s = scrubTo([{ t: 'prompt', field: 'NAME' }], 60_000)
    expect(s.awaiting).toBe('NAME')
  })
})

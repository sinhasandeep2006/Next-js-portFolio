'use client'
import { ActShell } from '@/acts/ActShell'
import { ActSplit } from '@/ui/ActSplit'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'

/** The retrieval pipeline, in the order a query actually traverses it. */
const STAGES = [
  { label: 'DOCUMENT', note: 'Source material' },
  { label: 'CHUNK', note: 'Split on structure' },
  { label: 'EMBED', note: 'Vectors' },
  { label: 'INDEX', note: 'Stored' },
  { label: 'RETRIEVE', note: 'Top-k by similarity' },
  { label: 'GENERATE', note: 'Grounded answer' },
] as const

export function Act10Rag() {
  const p = useActProgress('10-rag')
  // The act's beats start here, just past the heading's own entrance.
  const START = 0.15
  const run = reveal(p, START, 0.94)
  /** Position of the travelling query along the pipeline, 0…STAGES.length-1. */
  const head = run * (STAGES.length - 1)

  return (
    <ActShell actId="10-rag" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">

        <ActSplit
          eyebrow="retrieval augmented generation"
          serif="ANSWERS WITH"
          grotesk="RECEIPTS"
          sub="Retrieval first, generation second. That order is the whole point."
          progress={p}
        >
          <ol>
            {STAGES.map((stage, i) => {
              // A stage is live once the query reaches it and stays lit after,
              // so the finished diagram shows the whole path, not just a dot.
              const passed = head >= i - 0.001
              const active = Math.abs(head - i) < 0.5

              return (
                <li
                  key={stage.label}
                  className="relative grid grid-cols-[3.5rem_1fr] items-center gap-6 py-4 lg:py-5"
                >
                  {/* The spine, drawn between consecutive stages. */}
                  {i < STAGES.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[1.75rem] top-1/2 h-full w-px"
                      style={{
                        background: head > i ? 'var(--tint-b)' : 'var(--color-ramp-2)',
                        opacity: head > i ? 0.8 : 1,
                      }}
                    />
                  )}

                  <span
                    className="relative z-10 grid h-14 w-14 place-items-center rounded-full border font-mono text-[10px] transition-colors duration-300"
                    style={{
                      borderColor: passed ? 'var(--tint-b)' : 'var(--color-ramp-2)',
                      background: 'var(--color-ramp-0)',
                      color: passed ? 'var(--color-ramp-8)' : 'var(--color-ramp-4)',
                      boxShadow: active ? '0 0 0 6px color-mix(in srgb, var(--tint-b) 12%, transparent)' : 'none',
                    }}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>

                  <div style={{ opacity: passed ? 1 : 0.32 }}>
                    <p className="font-grotesk text-[clamp(1.1rem,2.6vw,2rem)] font-bold uppercase tracking-[-0.02em] text-ramp-8">
                      {stage.label}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ramp-5">
                      {stage.note}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </ActSplit>
      </div>
    </ActShell>
  )
}

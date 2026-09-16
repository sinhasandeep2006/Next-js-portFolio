'use client'
import { ActShell } from '@/acts/ActShell'
import { ActSplit } from '@/ui/ActSplit'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'

/**
 * The stack as strata, top to bottom.
 *
 * Every entry names technologies that appear in `stack` or in a project's tech
 * list; the layering is the claim being made — that the same person works at
 * all four depths.
 */
const LAYERS = [
  { name: 'INTERFACE', items: ['React', 'Next.js', 'TypeScript'] },
  { name: 'LOGIC', items: ['Node.js', 'Express', 'Python', 'RAG'] },
  { name: 'DATA', items: ['MongoDB', 'PostgreSQL', 'Vector search'] },
  { name: 'INFRASTRUCTURE', items: ['Docker', 'AWS', 'n8n', 'CI / CD'] },
] as const

export function Act14Machine() {
  const p = useActProgress('14-machine')
  // The act's beats start here, just past the heading's own entrance.
  const START = 0.15
  const build = reveal(p, START, 0.94)

  return (
    <ActShell actId="14-machine" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">

        <ActSplit
          eyebrow="the stack, end to end"
          serif="ONE PERSON,"
          grotesk="FOUR LAYERS"
          sub="Interface down to infrastructure."
          progress={p}
        >
          <div>
            {LAYERS.map((layer, i) => {
              const t = reveal(build, i * 0.2, i * 0.2 + 0.34)
              return (
                <div
                  key={layer.name}
                  className="grid grid-cols-[1fr_auto] items-center gap-6 border-b border-ramp-2 py-7 first:border-t"
                  style={{
                    opacity: t,
                    // Layers slide in from alternating sides, so the stack
                    // assembles rather than simply appearing.
                    transform: `translateX(${(1 - t) * (i % 2 ? 4 : -4)}rem)`,
                  }}
                >
                  <div>
                    <p
                      className="font-mono text-[10px] uppercase tracking-[0.26em]"
                      style={{ color: 'var(--tint-b)' }}
                    >
                      {String(i + 1).padStart(2, '0')} &middot; {layer.name}
                    </p>
                    <p className="mt-3 font-grotesk text-[clamp(1.2rem,3.4vw,2.6rem)] font-bold tracking-[-0.025em] text-ramp-8">
                      {layer.items.join('  ·  ')}
                    </p>
                  </div>

                  {/* A depth gauge: each layer sits further down the machine. */}
                  <span
                    aria-hidden="true"
                    className="hidden h-px w-[8vw] sm:block"
                    style={{
                      background: 'var(--tint-b)',
                      opacity: 0.25 + (i / LAYERS.length) * 0.75,
                    }}
                  />
                </div>
              )
            })}
          </div>
        </ActSplit>
      </div>
    </ActShell>
  )
}

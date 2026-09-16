'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { tailFade } from '@/scroll/progress'
import { barFor } from './bar'

export function Act02Initialization() {
  const p = useActProgress('02-initialization')
  const bar = barFor(p)
  const done = p >= 1

  return (
    <ActShell actId="02-initialization" complete={done}>
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden px-6">
        <div
          className="scrim w-[min(90vw,32rem)] font-mono text-[12px] leading-[2]"
          style={{ opacity: tailFade(p) }}
        >
          <p className="tracking-[0.22em] text-ramp-6">INITIALIZING PORTFOLIO...</p>

          <p className="mt-6 text-ramp-8" data-testid="init-bar">
            <span className="text-ramp-4">[</span>
            <span className="tracking-[0.1em]">{bar.blocks}</span>
            <span className="text-ramp-4">]</span>
            <span className="ml-4 tabular-nums">{bar.pct}%</span>
          </p>

          <p className={`mt-6 tracking-[0.14em] ${done ? 'text-ramp-8' : 'text-ramp-4'}`}>
            {bar.label}
          </p>
        </div>
      </div>
    </ActShell>
  )
}

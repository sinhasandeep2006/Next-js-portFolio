'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { tailFade } from '@/scroll/progress'

/**
 * The transition means Person -> Work, so the label states it once the
 * particles have dispersed rather than decorating the dispersal.
 */
export function Act05Shatter() {
  const p = useActProgress('05-shatter')
  const labelIn = Math.min(1, Math.max(0, (p - 0.55) / 0.25)) * tailFade(p)

  return (
    <ActShell actId="05-shatter" complete={p >= 0.98}>
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        <p
          className="scrim font-mono text-[11px] tracking-[0.34em] text-ramp-8"
          style={{ opacity: labelIn }}
        >
          PERSON
          <span className="mx-4 text-ramp-4">&rarr;</span>
          WORK
        </p>
      </div>
    </ActShell>
  )
}

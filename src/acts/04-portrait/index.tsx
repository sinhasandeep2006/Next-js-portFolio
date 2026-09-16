'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'

/**
 * Staggered label: each line fades up in turn, then the rule draws out.
 * `t` is the label's 0…1 reveal.
 */
function Label({ lines, t, className }: { lines: string[]; t: number; className: string }) {
  return (
    <div className={className}>
      {lines.map((line, i) => {
        const s = reveal(t, i * 0.2, i * 0.2 + 0.5)
        return (
          <span
            key={line}
            className="block"
            style={{ opacity: s, transform: `translateY(${(1 - s) * 0.8}rem)` }}
          >
            {line}
          </span>
        )
      })}
      <span
        className="mt-4 block h-px bg-ramp-5"
        style={{ width: `${reveal(t, 0.6, 1) * 1.25}rem` }}
      />
    </div>
  )
}

/**
 * The particles themselves are driven by the persistent canvas; this act
 * supplies the side labels and reserves the scroll length the assembly needs.
 * The monogram is revealed gradually, never immediately.
 */
export function Act04Portrait() {
  const p = useActProgress('04-portrait')
  // The labels resolve as the S completes (55%, see Particles). The sticky frame
  // unpins at ~71%, so they leave by scrolling rather than fading.
  const t = reveal(p, 0.36, 0.56)

  return (
    <ActShell actId="04-portrait" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden font-mono text-[11px] leading-[2] tracking-[0.3em] text-ramp-7">
        <Label
          lines={['SANDEEP', 'SINHA']}
          t={t}
          className="absolute left-[9%] top-1/2 -translate-y-1/2 max-md:bottom-24 max-md:left-6 max-md:top-auto max-md:translate-y-0"
        />
        <Label
          lines={['BUILDING', 'IDEAS INTO', 'REALITY']}
          t={reveal(p, 0.42, 0.62)}
          className="absolute right-[9%] top-1/2 -translate-y-1/2 max-md:bottom-24 max-md:right-6 max-md:top-auto max-md:translate-y-0"
        />
      </div>
    </ActShell>
  )
}

'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { tailFade } from '@/scroll/progress'
import { identity } from '@/content/content'
import { placements } from './layout'

const OFFSCREEN: Record<string, [number, number]> = {
  left: [-60, 0], right: [60, 0], top: [0, -50], bottom: [0, 50],
}

export function Act03Data() {
  const p = useActProgress('03-data')
  const items = placements([...identity.keywords, ...identity.figures])

  return (
    <ActShell actId="03-data" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden" style={{ opacity: tailFade(p) }}>
        {items.map((item) => {
          const [ox, oy] = OFFSCREEN[item.from]
          // Elements travel from offscreen to their deliberate final position.
          // Depth scales the distance so the field reads as volumetric.
          const t = Math.min(1, p * (0.6 + item.depth * 0.7))
          const dx = ox * (1 - t) * item.depth
          const dy = oy * (1 - t) * item.depth
          const isFigure = identity.figures.includes(item.label)

          return (
            <span
              key={item.label}
              className={`absolute whitespace-nowrap ${
                isFigure
                  ? 'font-grotesk text-[clamp(1.1rem,2.6vw,2.2rem)] text-ramp-7'
                  : 'font-mono text-[11px] tracking-[0.2em] text-ramp-5'
              }`}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `translate(calc(-50% + ${dx}vw), calc(-50% + ${dy}vh))`,
                opacity: Math.min(1, t * 1.6),
              }}
            >
              {item.label}
            </span>
          )
        })}
      </div>
    </ActShell>
  )
}

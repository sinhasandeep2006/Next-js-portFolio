'use client'
import { ActShell } from '@/acts/ActShell'
import { ActSplit } from '@/ui/ActSplit'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'
import { stack } from '@/content/content'
import { placements } from '@/acts/03-data/layout'

/**
 * The stack as a field.
 *
 * Reuses the placement helper the opening data act uses, so the two fields in
 * the piece share a composition logic — the second one reads as a return to a
 * place the reader has already been, which is the point of putting it here.
 */
export function Act15TechField() {
  const p = useActProgress('15-tech-field')
  const settle = reveal(p, 0.2, 0.9)
  const items = placements([...stack])

  return (
    <ActShell actId="15-tech-field" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">
        <ActSplit
          eyebrow={`${stack.length} technologies`}
          serif="EVERYTHING"
          grotesk="IN REACH"
          progress={p}
          wide
        >
          {/* The words are positioned as a percentage of this box, so it needs
              a height of its own now that it sits in a grid cell rather than
              filling the viewport. */}
          <div className="relative h-[min(62vh,32rem)]">
            {items.map((item, i) => {
              const t = reveal(settle, (i / items.length) * 0.5, (i / items.length) * 0.5 + 0.5)
              return (
                <span
                  key={item.label}
                  className="absolute whitespace-nowrap font-grotesk font-semibold"
                  style={{
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    // Depth drives both the scale and how far the word travels,
                    // so the field reads as having volume rather than being flat.
                    transform: `translate(-50%, -50%) scale(${0.75 + item.depth * 0.5}) translateY(${(1 - t) * 4}rem)`,
                    opacity: t * (0.5 + item.depth * 0.4),
                    fontSize: `clamp(0.8rem, ${0.7 + item.depth * 1.1}vw, 1.9rem)`,
                    color: item.depth > 0.9 ? 'var(--color-ramp-8)' : 'var(--color-ramp-6)',
                  }}
                >
                  {item.label}
                </span>
              )
            })}
          </div>
        </ActSplit>
      </div>
    </ActShell>
  )
}

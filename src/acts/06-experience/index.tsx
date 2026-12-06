'use client'
import { ActShell } from '@/acts/ActShell'
import { ActSplit } from '@/ui/ActSplit'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'
import { experience } from '@/content/content'
import { ACTS } from '@/acts/registry'

/**
 * The experience chapter.
 *
 * Roles arrive one at a time as the act scrolls, each from its own slice of
 * the remaining progress. Splitting the span by `experience.length` rather
 * than by fixed constants means adding a role re-paces the act automatically
 * instead of crowding the last one off the end.
 */
export function Act06Experience() {
  const p = useActProgress('06-experience')
  // The frame is only pinned between these two points: progress runs over
  // (height + 100vh), but the sticky frame holds still for just (height - 100vh)
  // of it. Every role has to land inside that window — spreading them to 1.0
  // put the last role after the pin released, so it scrolled away unread.
  const H = ACTS.find((a) => a.id === '06-experience')!.heightVh
  const PIN_IN = 100 / (H + 100)
  const PIN_OUT = H / (H + 100)
  // The first role finishes arriving just as the frame pins.
  const START = PIN_IN * 0.6
  const span = (PIN_OUT - START) / experience.length
  const TOTAL = String(experience.length).padStart(2, '0')

  return (
    <ActShell actId="06-experience" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">

        <ActSplit
          eyebrow="experience.timeline()"
          serif="WHERE I HAVE"
          grotesk="BUILT"
          sub="Roles, and what actually shipped in them."
          progress={p}
        >
          {/*
            One role at a time, stacked in a single grid cell.
            
            They used to sit in a flow list. That worked while there was one
            role in the data and broke silently the moment there were three:
            the parent is a pinned frame with overflow-hidden and no scroll of
            its own, so at 390px the list ran 1792px inside an 844px window and
            over half the CV simply could not be reached.
            
            `grid` with every item in cell 1/1 is what makes this need no
            measurement — the row sizes itself to the tallest role, and the
            act stays correct however many roles the data grows to.
          */}
          <ol className="grid">
            {experience.map((role, i) => {
              const from = START + i * span
              const inT = reveal(p, from, from + span * 0.3)
              // The last role holds to the end rather than fading into nothing.
              const outT =
                i === experience.length - 1 ? 0 : reveal(p, from + span * 0.82, from + span)
              const t = inT * (1 - outT)
              return (
                <li
                  key={role.n}
                  className="[grid-area:1/1] border-t border-ramp-2 pt-4 lg:pt-8"
                  style={{
                    opacity: t,
                    transform: `translateY(${(1 - inT) * 2.5}rem)`,
                    pointerEvents: t > 0.5 ? 'auto' : 'none',
                  }}
                >
                  <div className="mb-3 flex flex-wrap lg:mb-4 items-baseline justify-between gap-x-6 gap-y-2 font-mono text-label uppercase tracking-label text-ramp-5">
                    <span>
                      <span className="text-ramp-7">{role.n}</span>
                      <span className="mx-2 text-ramp-4">/</span>
                      <span className="text-ramp-4">{TOTAL}</span>
                      <span className="mx-3 text-ramp-4">·</span>
                      {role.duration}
                    </span>
                    {/* The array is ordered most-recent-first, so the first
                        entry is the current one and needs no flag in the data. */}
                    {i === 0 && (
                      <span className="border border-ramp-3 px-3 py-1 text-label text-ramp-7">
                        Current
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-grotesk text-title font-semibold tracking-title text-ramp-8">
                      {role.role}
                    </h3>
                    <p
                      className="mt-1 font-grotesk text-body font-medium"
                      style={{ color: 'var(--tint-b)' }}
                    >
                      {role.company}
                    </p>
                    <p className="mt-1 max-w-measure font-grotesk text-body text-ramp-5">{role.summary}</p>

                    <ul className="mt-3 max-w-measure space-y-1.5 lg:mt-5 lg:space-y-2">
                      {role.responsibilities.map((line) => (
                        <li
                          key={line}
                          className="flex gap-3 font-grotesk text-body leading-relaxed text-ramp-6"
                        >
                          <span className="mt-[0.55em] h-px w-3 shrink-0 bg-ramp-4" />
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p className="mt-4 font-mono text-label lg:mt-5 uppercase tracking-label text-ramp-4">
                    {role.tech.join('  /  ')}
                  </p>
                </li>
              )
            })}
          </ol>
        </ActSplit>
      </div>
    </ActShell>
  )
}

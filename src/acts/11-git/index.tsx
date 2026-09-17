'use client'
import { ActShell } from '@/acts/ActShell'
import { ActSplit } from '@/ui/ActSplit'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'
import { useSelfClock } from '@/ui/useSelfClock'

/**
 * A commit graph.
 *
 * `lane` is the branch track (0 = main, 1 = feature) and `from` names the first
 * parent, which is what lets the branch and the merge be drawn from the same
 * list rather than hand-positioned as separate shapes.
 */
type Commit = {
  id: string
  lane: 0 | 1
  message: string
  /** First parent: the commit this one continues from, on its own lane. */
  from?: string
  /** Second parent. Only a merge has one, and drawing it is what closes the loop. */
  merges?: string
}

const COMMITS: readonly Commit[] = [
  { id: 'a1c3f0e', lane: 0, message: 'init: scaffold api + auth' },
  { id: '7b2d914', lane: 0, message: 'feat: locale registry', from: 'a1c3f0e' },
  { id: 'e40aa72', lane: 1, message: 'feat: admin translation editor', from: '7b2d914' },
  { id: '2f18c5b', lane: 1, message: 'test: cover fallback chain', from: 'e40aa72' },
  { id: '9dd3e61', lane: 0, message: 'fix: cache invalidation on publish', from: '7b2d914' },
  { id: 'c07b4aa', lane: 0, message: 'merge: admin editor', from: '9dd3e61', merges: '2f18c5b' },
  { id: '5e9f228', lane: 0, message: 'chore: docker compose for prod', from: 'c07b4aa' },
]

const STEP_Y = 62
const TOP = 40

/**
 * Two drawings of the same graph. The wide one sets hash and message on one
 * line, and scaled into a phone column that came out at 6px. The narrow one
 * tucks the lanes in and stacks the hash over the message, so its viewBox is
 * about as wide as a phone and the type renders near its written size.
 */
const LAYOUTS = {
  wide: {
    laneX: [110, 240], box: `80 ${TOP - 32} 700`,
    idX: 340, idDy: -2, idSize: 12,
    msgX: 440, msgDy: -2, msgSize: 12,
  },
  narrow: {
    laneX: [20, 60], box: `6 ${TOP - 32} 392`,
    idX: 92, idDy: -8, idSize: 11,
    msgX: 92, msgDy: 11, msgSize: 14,
  },
} as const

/** Dwell on each commit before the next one lands, in ms. */
const COMMIT_MS = 430

function Graph({
  layout,
  shown,
  className,
}: {
  layout: keyof typeof LAYOUTS
  shown: number
  className: string
}) {
  const L = LAYOUTS[layout]
  const POS = new Map(COMMITS.map((c, i) => [c.id, { x: L.laneX[c.lane], y: TOP + i * STEP_Y }]))

  return (
    <svg
      // Cropped to the graph's own bounds: the round 0 0 900 x box left a
      // dead column on the right and a dead row under the last commit,
      // which only shrank the drawing.
      viewBox={`${L.box} ${COMMITS.length * STEP_Y + 20}`}
      className={className}
      role="img"
      aria-label="Commit graph: a feature branch for the admin translation editor, merged back into main."
    >
      {COMMITS.flatMap((commit, i) => {
        const b = POS.get(commit.id)!
        const t = reveal(shown - i, 0, 0.6)

        // Both parents are drawn the same way. Without the second one the
        // commit labelled "merge" has nothing flowing into it and the
        // branch simply stops — the one thing the graph exists to show.
        return [commit.from, commit.merges].flatMap((parentId, which) => {
          if (!parentId) return []
          const a = POS.get(parentId)!
          // Same lane is a straight drop; a lane change curves, which is
          // what makes a branch read as a branch.
          const d =
            a.x === b.x
              ? `M ${a.x} ${a.y} V ${b.y}`
              : `M ${a.x} ${a.y} C ${a.x} ${a.y + STEP_Y * 0.6}, ${b.x} ${b.y - STEP_Y * 0.6}, ${b.x} ${b.y}`
          return [
            <path
              key={`edge-${commit.id}-${which}`}
              d={d}
              fill="none"
              stroke={
                commit.lane === 1 || a.x !== b.x
                  ? 'var(--tint-b)'
                  : 'var(--color-ramp-4)'
              }
              strokeWidth={1.5}
              opacity={t * 0.9}
            />,
          ]
        })
      })}

      {COMMITS.map((commit, i) => {
        const pos = POS.get(commit.id)!
        const t = reveal(shown - i, 0, 0.5)
        const merge = commit.message.startsWith('merge')
        return (
          <g key={commit.id} opacity={t}>
            <circle
              cx={pos.x}
              cy={pos.y}
              r={merge ? 9 : 6}
              fill={merge ? 'var(--tint-b)' : 'var(--color-ramp-0)'}
              stroke={commit.lane === 1 ? 'var(--tint-b)' : 'var(--color-ramp-6)'}
              strokeWidth={1.5}
            />
            <text
              x={L.idX}
              y={pos.y + L.idDy}
              className="font-mono"
              fontSize={L.idSize}
              fill="var(--color-ramp-4)"
            >
              {commit.id}
            </text>
            <text
              x={L.msgX}
              y={pos.y + L.msgDy}
              className="font-mono"
              fontSize={L.msgSize}
              fill="var(--color-ramp-7)"
            >
              {commit.message}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function Act11Git() {
  const p = useActProgress('11-git')
  // The act's beats start here, just past the heading's own entrance.
  const START = 0.15

  // The history writes itself on arrival. A commit graph is a sequence of
  // events in time, so replaying it against a scroll wheel inverts the one
  // thing it is trying to show.
  const armed = p > START * 0.8 && p < 0.98
  const elapsed = useSelfClock(armed, COMMITS.length * COMMIT_MS + 600)
  const shown = elapsed / COMMIT_MS

  return (
    <ActShell actId="11-git" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">

        <ActSplit
          eyebrow="git log --graph"
          serif="HOW IT GOT"
          grotesk="HERE"
          sub="Branches, a fix, and a merge that closed the loop."
          progress={p}
        >
          <Graph layout="narrow" shown={shown} className="w-full lg:hidden" />
          <Graph layout="wide" shown={shown} className="hidden max-h-[70vh] w-full lg:block" />
        </ActSplit>
      </div>
    </ActShell>
  )
}

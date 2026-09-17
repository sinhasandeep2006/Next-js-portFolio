'use client'
import { ActShell } from '@/acts/ActShell'
import { ActSplit } from '@/ui/ActSplit'
import { useActProgress } from '@/scroll/useActProgress'

/**
 * The architecture, drawn rather than described.
 *
 * Nodes and edges are laid out by hand in the SVG's own coordinate space. A
 * force layout would be more general and would also place these eight boxes
 * worse than a person can — the diagram is fixed, so its positions are data.
 */
/**
 * `x`/`y` place a node in the landscape drawing, `px`/`py` in the portrait one.
 * Scaled into a phone column the landscape diagram set its labels at ~4px, so
 * below `lg` the same graph is laid out two boxes wide and read top to bottom.
 */
const NODES = [
  { id: 'client', label: 'CLIENT', sub: 'React / Next.js', x: 80, y: 240, px: 20, py: 0 },
  { id: 'gateway', label: 'API', sub: 'Express / REST', x: 330, y: 240, px: 20, py: 84 },
  { id: 'auth', label: 'AUTH', sub: 'JWT', x: 330, y: 70, px: 210, py: 84 },
  { id: 'service', label: 'SERVICES', sub: 'Domain logic', x: 580, y: 240, px: 20, py: 168 },
  { id: 'queue', label: 'QUEUE', sub: 'n8n workflows', x: 580, y: 70, px: 210, py: 168 },
  { id: 'db', label: 'DATABASE', sub: 'MongoDB', x: 830, y: 160, px: 210, py: 252 },
  { id: 'vector', label: 'VECTORS', sub: 'Embeddings', x: 830, y: 330, px: 210, py: 336 },
  { id: 'assets', label: 'ASSETS', sub: 'Cloudinary', x: 580, y: 410, px: 20, py: 252 },
] as const

const W = 150
const H = 66

type NodeId = (typeof NODES)[number]['id']

const EDGES: readonly (readonly [NodeId, NodeId])[] = [
  ['client', 'gateway'],
  ['gateway', 'auth'],
  ['gateway', 'service'],
  ['service', 'queue'],
  ['service', 'db'],
  ['service', 'vector'],
  ['service', 'assets'],
]

const BY_ID = new Map(NODES.map((n) => [n.id, n]))

const at = (n: (typeof NODES)[number], portrait: boolean) =>
  portrait ? { x: n.px, y: n.py } : { x: n.x, y: n.y }

/** Centre-to-centre path between two nodes, routed with a single elbow. */
function edgePath(fromId: NodeId, toId: NodeId, portrait: boolean): string {
  const a = at(BY_ID.get(fromId)!, portrait)
  const b = at(BY_ID.get(toId)!, portrait)
  const ax = a.x + W / 2
  const ay = a.y + H / 2
  const bx = b.x + W / 2
  const by = b.y + H / 2
  // A horizontal run out of the source and into the target, joined by one
  // vertical segment. Straight lines read as a system diagram; curves read as
  // decoration.
  const mid = (ax + bx) / 2
  return `M ${ax} ${ay} H ${mid} V ${by} H ${bx}`
}

/** Seconds between successive elements entering. */
const NODE_STAGGER = 0.12
const EDGE_STAGGER = 0.16
/** Edges start once there are boxes on screen for them to connect. */
const EDGE_LEAD = 0.45

/** Mounted by the act on arrival, which is what starts its CSS entrance. */
function Diagram({ portrait, className }: { portrait: boolean; className: string }) {
  return (
    <svg
      // Cropped to the drawing's own bounds plus a small margin, rather
      // than a round 0 0 1010 500. The default box carried ~15% empty
      // space on every side, which shrank the boxes for nothing — this
      // fills the same screen area with a bigger diagram.
      viewBox={portrait ? '10 -10 360 422' : '52 40 956 464'}
      // Still bounded in both axes, or a short window loses the bottom
      // row off-screen; the cap is loose enough not to bite at 16:9.
      className={className}
      role="img"
      aria-label="System architecture: client to API to services, backed by a database, vector store, queue and asset storage."
    >
      {EDGES.map(([from, to], i) => (
        <path
          key={`${from}-${to}`}
          className="diagram-edge"
          d={edgePath(from, to, portrait)}
          fill="none"
          stroke="var(--tint-b)"
          strokeWidth={1.5}
          opacity={0.55}
          style={{ animationDelay: `${EDGE_LEAD + i * EDGE_STAGGER}s` }}
        />
      ))}

      {NODES.map((node, i) => {
        const { x, y } = at(node, portrait)
        return (
          <g
            key={node.id}
            className="diagram-node"
            style={{ animationDelay: `${i * NODE_STAGGER}s` }}
          >
            <rect
              x={x}
              y={y}
              width={W}
              height={H}
              fill="var(--color-ramp-0)"
              stroke="var(--color-ramp-3)"
              strokeWidth={1}
            />
            <text
              x={x + 16}
              y={y + 28}
              className="font-mono"
              fontSize={12}
              letterSpacing={2.4}
              fill="var(--color-ramp-8)"
            >
              {node.label}
            </text>
            <text
              x={x + 16}
              y={y + 48}
              className="font-mono"
              fontSize={10}
              letterSpacing={1}
              fill="var(--color-ramp-5)"
            >
              {node.sub}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function Act08UnderTheHood() {
  const p = useActProgress('08-under-the-hood')
  // The act's beats start here, just past the heading's own entrance.
  const START = 0.15

  // The diagram draws itself on arrival rather than tracking scroll position.
  // Scrubbing a construction makes the reader responsible for animating it,
  // and it then only looks right at one scroll speed.
  //
  // Remounting on this boolean is what restarts the CSS animations, so someone
  // who scrolls back up sees it build again rather than finding it finished.
  const armed = p > START * 0.8

  return (
    <ActShell actId="08-under-the-hood" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">

        <ActSplit
          eyebrow="system.render()"
          serif="UNDER"
          grotesk="THE HOOD"
          sub="What is actually running behind the interface."
          progress={p}
        >
          {armed && (
            <>
              <Diagram portrait className="w-full lg:hidden" />
              <Diagram portrait={false} className="hidden max-h-[70vh] w-full lg:block" />
            </>
          )}
        </ActSplit>
      </div>
    </ActShell>
  )
}

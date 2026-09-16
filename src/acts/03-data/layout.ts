export type Placement = {
  label: string
  from: 'left' | 'right' | 'top' | 'bottom'
  /** Final position, in viewport percent. */
  x: number
  y: number
  /** Parallax depth multiplier; higher travels further. */
  depth: number
}

const DIRS = ['left', 'right', 'top', 'bottom'] as const

/**
 * Elements enter from different directions but every one has a deliberate
 * final position. Positions derive from the index rather than a random seed,
 * so the composition is reproducible and can be art-directed.
 */
export function placements(labels: string[]): Placement[] {
  const n = labels.length
  return labels.map((label, i) => {
    // Golden-angle distribution avoids the clustering a naive grid produces
    // while remaining fully deterministic.
    const a = i * 2.399963
    const r = 0.28 + 0.5 * Math.sqrt((i + 0.5) / Math.max(n, 1))
    return {
      label,
      from: DIRS[i % 4],
      x: Math.round((50 + Math.cos(a) * r * 42) * 100) / 100,
      y: Math.round((50 + Math.sin(a) * r * 38) * 100) / 100,
      depth: 0.4 + ((i * 7) % 5) * 0.18,
    }
  })
}

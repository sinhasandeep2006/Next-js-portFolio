'use client'
import { useEffect, useRef, useState } from 'react'
import { buildAsciiGrid, decodeFrame, trimGrid, CELL_ASPECT } from './ascii'
import { DEFAULT_CROP, type Crop } from '@/three/identity/portrait'
import { spectrumAt } from '@/design/tokens'

type Props = {
  src: string
  /** Character columns. Higher is more detailed and more expensive to render. */
  cols?: number
  /** Milliseconds for the decode sweep to cross the portrait. */
  decodeMs?: number
  crop?: Crop
  className?: string
}

/**
 * The portrait rendered as ASCII, decoding itself on mount.
 *
 * The photo is sampled once into a character grid; the animation then only
 * swaps characters, so no image work happens per frame.
 */
export function AsciiPortrait({
  src,
  cols = 116,
  decodeMs = 2600,
  crop = DEFAULT_CROP,
  className = '',
}: Props) {
  const region = crop
  const [grid, setGrid] = useState<string[]>([])
  const [frame, setFrame] = useState<string[]>([])
  const [fontPx, setFontPx] = useState(6)
  const box = useRef<HTMLDivElement>(null)
  const raf = useRef(0)

  // Sample the photo into a grid, once.
  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.src = src
        await img.decode()
        if (cancelled) return

        const sx = region.x * img.naturalWidth
        const sy = region.y * img.naturalHeight
        const sw = region.w * img.naturalWidth
        const sh = region.h * img.naturalHeight

        // Rows are scaled by the cell aspect so the face is not stretched:
        // a monospace cell is about twice as tall as it is wide.
        const rows = Math.max(1, Math.round((sh / sw) * cols * CELL_ASPECT))

        const canvas = document.createElement('canvas')
        canvas.width = cols
        canvas.height = rows
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows)

        const { data } = ctx.getImageData(0, 0, cols, rows)
        const trimmed = trimGrid(buildAsciiGrid(data, cols, rows))
        if (!cancelled && trimmed.length > 0) setGrid(trimmed)
      } catch {
        // No photo, or an unreadable one: the panel simply stays empty rather
        // than rendering a broken figure.
      }
    })()

    return () => {
      cancelled = true
    }
    // Depend on the crop's values, not its identity: an inline object literal
    // from a caller would be a new reference every render and re-sample forever.
  }, [src, cols, region.x, region.y, region.w, region.h])

  // Run the decode sweep — but not until the entry loader has cleared.
  //
  // This component mounts behind the loader, so an unguarded sweep would run
  // and finish while the viewport is still covered: the animation would exist
  // but nobody would ever see it.
  useEffect(() => {
    if (grid.length === 0) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFrame(grid)
      return
    }

    let cancelled = false

    const run = () => {
      if (cancelled) return
      const start = performance.now()
      let tick = 0
      const step = (now: number) => {
        const p = (now - start) / decodeMs
        tick++
        setFrame(decodeFrame(grid, p, tick))
        if (p < 1) raf.current = requestAnimationFrame(step)
      }
      raf.current = requestAnimationFrame(step)
    }

    if (document.body.dataset.loading !== 'true') {
      run()
      return () => {
        cancelled = true
        cancelAnimationFrame(raf.current)
      }
    }

    // Hold the unresolved grid on screen and wait for the loader to finish.
    setFrame(decodeFrame(grid, 0, 0))
    const mo = new MutationObserver(() => {
      if (document.body.dataset.loading !== 'true') {
        mo.disconnect()
        run()
      }
    })
    mo.observe(document.body, { attributes: true, attributeFilter: ['data-loading'] })

    return () => {
      cancelled = true
      mo.disconnect()
      cancelAnimationFrame(raf.current)
    }
  }, [grid, decodeMs])

  // Size the type from the grid's ACTUAL width, not the requested column count.
  // Trimming removes the blank margin around the figure, so the finished grid
  // is far narrower than `cols`; sizing from `cols` renders the face tiny.
  useEffect(() => {
    const el = box.current
    if (!el || grid.length === 0) return

    const fit = () => {
      const width = el.clientWidth
      const gridCols = grid[0]?.length ?? 1
      // A monospace advance is ~0.6em; solve for the size that fills the panel.
      setFontPx(Math.max(2, (width / gridCols / 0.6) * 0.98))
    }
    fit()

    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [grid])

  const shown = frame.length > 0 ? frame : grid

  return (
    <div ref={box} className={`relative w-full ${className}`}>
      {/*
        The aurora runs violet exactly where the portrait sits, and violet
        glyphs on a violet ground read as mush however bright they are. This
        well darkens the ground behind the figure so the glyphs have something
        to sit against.
      */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-[12%] -inset-y-[10%]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(7,7,14,0.82) 0%, rgba(7,7,14,0.55) 55%, transparent 78%)',
        }}
      />
      <pre
        data-ascii-portrait
        data-ascii-ready={grid.length > 0}
        data-ascii-cols={grid[0]?.length ?? 0}
        aria-label="Portrait of Sandeep Sinha rendered in ASCII characters"
        role="img"
        className="relative select-none whitespace-pre font-mono font-medium leading-[1]"
        style={{ fontSize: `${fontPx}px` }}
      >
        {/* Coloured per row rather than per character: a span per glyph would
            be tens of thousands of nodes rebuilt every animation frame. A row
            is one node, and the sweep still reads as a continuous gradient. */}
        {shown.map((row, y) => (
          <span
            key={y}
            className="block"
            // Lightened: at full saturation the glyphs sink into the coloured
            // ground behind them rather than reading as a figure on top of it.
            style={{
              color: spectrumAt(shown.length > 1 ? y / (shown.length - 1) : 0, 0.74),
            }}
          >
            {row}
          </span>
        ))}
      </pre>
    </div>
  )
}




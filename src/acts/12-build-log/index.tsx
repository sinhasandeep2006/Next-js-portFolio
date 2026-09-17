'use client'
import { ActShell } from '@/acts/ActShell'
import { ActSplit } from '@/ui/ActSplit'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'
import { buildLog } from '@/content/content'

export function Act12BuildLog() {
  const p = useActProgress('12-build-log')
  // The act's beats start here, just past the heading's own entrance.
  const START = 0.15
  const build = reveal(p, START, 0.94)

  return (
    <ActShell actId="12-build-log" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">

        <ActSplit
          eyebrow="build.log"
          serif="THE WORK"
          grotesk="ITSELF"
          sub="Short captures from the machine this was built on."
          progress={p}
        >
          <div className="grid grid-cols-2 gap-px bg-ramp-2 xl:grid-cols-3">
            {buildLog.map((tile, i) => {
              const t = reveal(build, (i / buildLog.length) * 0.7, (i / buildLog.length) * 0.7 + 0.3)
              return (
                <figure
                  key={tile.label}
                  className="relative aspect-[16/10] overflow-hidden bg-ramp-0"
                  style={{ opacity: t }}
                >
                  {/* A clip when there is one; otherwise the tile stands on its
                      own rather than showing a broken frame. The captures are
                      still to be recorded. */}
                  {tile.webm ? (
                    <video
                      className="h-full w-full object-cover"
                      poster={tile.poster}
                      autoPlay
                      muted
                      loop
                      playsInline
                    >
                      <source src={tile.webm} type="video/webm" />
                      {tile.mp4 && <source src={tile.mp4} type="video/mp4" />}
                    </video>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 opacity-40"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(0deg, color-mix(in srgb, var(--tint-b) 20%, transparent) 0 1px, transparent 1px 7px)',
                      }}
                    />
                  )}

                  <figcaption className="absolute inset-x-0 bottom-0 flex items-baseline justify-between p-3 sm:p-5">
                    <span className="font-grotesk text-[11px] font-bold sm:text-[13px] uppercase tracking-[0.06em] text-ramp-8">
                      {tile.label}
                    </span>
                    <span className="font-mono text-label tracking-label text-ramp-4">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </figcaption>
                </figure>
              )
            })}
          </div>
        </ActSplit>
      </div>
    </ActShell>
  )
}

'use client'
import { useEffect } from 'react'
import { ActShell } from '@/acts/ActShell'
import { Display } from '@/ui/Display'
import { useActProgress } from '@/scroll/useActProgress'
import { projects } from '@/content/content'
import type { Project } from '@/content/types'
import { ProjectTerminal } from './ProjectTerminal'

function Shot({ project, className }: { project: Project; className: string }) {
  return (
    <div className={`overflow-hidden border border-ramp-2 bg-ramp-1 ${className}`}>
      {project.video ? (
        <video
          src={project.video}
          aria-label={`${project.name} demo`}
          className="h-full w-full object-cover object-top"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
      ) : project.image ? (
        <img
          src={project.image}
          alt={`${project.name} screenshot`}
          className="h-full w-full object-cover object-top"
          loading="lazy"
        />
      ) : (
        <div className="flex h-full items-center justify-center bg-[linear-gradient(var(--color-ramp-1)_1px,transparent_1px),linear-gradient(90deg,var(--color-ramp-1)_1px,transparent_1px)] bg-[size:24px_24px] font-mono text-[10px] tracking-[0.3em] text-ramp-4">
          {project.name}
        </div>
      )}
    </div>
  )
}

/**
 * Screenshot, stack, summary and links: everything but the terminal.
 *
 * `compact` is the half-height card that sits two to a column beside a full
 * one, so it lays the screenshot beside the text and drops the pipeline list.
 */
function ProjectDetails({ project, compact = false }: { project: Project; compact?: boolean }) {
  const body = (
    <>
      <p className={`${compact ? '' : 'mt-5 '}font-mono text-[10px] uppercase tracking-[0.3em] text-ramp-5`}>
        <span style={{ color: 'var(--tint-b)' }}>{project.n}</span>
        <span className="mx-3 text-ramp-4">/</span>
        {project.tech.slice(0, 3).join(' / ')}
      </p>

      <h3
        className={`${compact ? 'mt-2' : 'mt-3'} font-grotesk font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-ramp-8 ${
          compact ? 'text-[clamp(1.3rem,2vw,1.7rem)]' : 'text-[clamp(1.8rem,3.6vw,3rem)]'
        }`}
      >
        {project.name}
      </h3>

      <p
        className={`max-w-measure font-grotesk text-body leading-relaxed text-ramp-6 ${
          compact ? 'mt-3 line-clamp-3' : 'mt-4'
        }`}
      >
        {project.positioning}
      </p>

      {!compact && (
        <ol className="mb-5 mt-4 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.16em] text-ramp-6">
          {project.pipeline.map((stage, i) => (
            <li key={stage} className="flex gap-3">
              {i > 0 && <span style={{ color: 'var(--tint-b)' }}>→</span>}
              {stage}
            </li>
          ))}
        </ol>
      )}

      <div
        className={`mt-auto flex flex-wrap gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-[0.22em] ${
          compact ? 'pt-4' : 'border-t border-ramp-2 pt-4'
        }`}
      >
        {project.liveUrl && (
          <a href={project.liveUrl} target="_blank" rel="noreferrer" data-cursor="view" className="text-ramp-8 hover:underline">
            Launch {project.name.split(' ')[0]} ↗
          </a>
        )}
        {project.sourceUrl && (
          <a href={project.sourceUrl} target="_blank" rel="noreferrer" data-cursor="view" className="text-ramp-5 hover:text-ramp-8">
            {project.backendUrl ? 'Frontend' : 'Source'} ↗
          </a>
        )}
        {project.backendUrl && (
          <a href={project.backendUrl} target="_blank" rel="noreferrer" data-cursor="view" className="text-ramp-5 hover:text-ramp-8">
            Backend ↗
          </a>
        )}
        {!compact && <span className="text-ramp-4">{project.tech.slice(3).join(' · ')}</span>}
      </div>
    </>
  )

  if (compact) {
    return (
      <div className="grid h-full gap-5 bg-ramp-0 p-5 sm:grid-cols-[2fr_3fr]">
        <Shot project={project} className="aspect-[16/9] sm:aspect-auto sm:h-full" />
        <div className="flex min-w-0 flex-col">{body}</div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col bg-ramp-0 p-5 sm:p-6">
      {/* Takes whatever height the row leaves once the text is set. */}
      <Shot project={project} className="aspect-[16/9] lg:aspect-auto lg:min-h-0 lg:flex-1" />
      {body}
    </div>
  )
}

/**
 * The work chapter.
 *
 * The first project is a bento card: case-study details on the left, a live
 * deploy terminal on the right. The rest follow in groups of three: one full
 * card on the left, two compact ones stacked on the right, and a leftover
 * project runs full width at half height. It flows with the page rather than pinning to the viewport —
 * the terminal is clicked, and a scroll-driven frame would move out from under
 * the pointer.
 */
export function Act07Projects() {
  const p = useActProgress('07-projects')
  const [featured, ...rest] = projects

  // Cards flash in once, when a sixth of them is on screen. On a clock rather
  // than scrubbed to scroll: a flash dragged out by a slow wheel is just a
  // slow fade.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.setAttribute('data-in', '')
          io.unobserve(e.target)
        }
      },
      { threshold: 0.15 },
    )
    document.querySelectorAll('[data-act="07-projects"] .flash-in').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <ActShell actId="07-projects" complete={p >= 0.5}>
      <div className="relative mx-auto w-[min(94vw,88rem)] py-28">
        <div className="reveal-in">
          <Display
            eyebrow="selected work"
            serif="THINGS I HAVE"
            grotesk="SHIPPED"
            sub={`${projects.length} case studies — press START to deploy the first.`}
            align="left"
            size="column"
          />
        </div>

        {/* The lead project keeps the full case study with its live terminal;
            the rest sit two to a row as cards, so the section does not become
            one long column of identical terminals. */}
        {featured && (
          <article className="flash-in mt-16 grid gap-px border border-ramp-2 bg-ramp-2 lg:grid-cols-[1.15fr_1fr]">
            <ProjectDetails project={featured} />

            {/*
              min-w-0 is load-bearing. A grid item's automatic minimum size
              is its min-content width, and this column's min-content is the
              terminal's header row — an unbreakable
              "sandeep@deploy — <project name>" at 289px. That forced the
              card to 409px inside a 367px container and gave the whole page
              a horizontal scrollbar at phone widths. The `truncate` on that
              header could never fire, because nothing ever asked the column
              to be narrower than its content.
            */}
            <div className="min-w-0 bg-ramp-0 p-3 sm:p-4">
              <ProjectTerminal project={featured} />
            </div>
          </article>
        )}

        {rest.length > 0 && (
          // Groups of three: one full card on the left spanning two rows, two
          // compact cards stacked on the right. A project left over at the end
          // has no pair to stand beside, so it runs full width at one row high.
          // Rows are a fixed height on desktop, so every card in a row lines up
          // regardless of how long its copy runs.
          <div className="mt-6 grid gap-6 lg:auto-rows-[15.5rem] lg:grid-cols-2">
            {rest.map((project, i) => {
              const leftover = i === rest.length - 1 && i % 3 === 0
              const lead = i % 3 === 0 && !leftover
              return (
                <article
                  key={project.n}
                  // Staggered within a group, so the left card lands first
                  // and the two beside it follow.
                  style={{ '--flash-delay': `${(i % 3) * 140}ms` } as React.CSSProperties}
                  className={`flash-in overflow-hidden border border-ramp-2 ${
                    lead ? 'lg:row-span-2' : leftover ? 'lg:col-span-2' : ''
                  }`}
                >
                  <ProjectDetails project={project} compact={!lead} />
                </article>
              )
            })}
          </div>
        )}
      </div>
    </ActShell>
  )
}

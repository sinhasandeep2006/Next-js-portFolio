'use client'
import { ActShell } from '@/acts/ActShell'
import { Display } from '@/ui/Display'
import { useActProgress } from '@/scroll/useActProgress'
import { projects } from '@/content/content'
import { ProjectTerminal } from './ProjectTerminal'

/**
 * The work chapter.
 *
 * One bento card per project: the screenshot and case-study details on the
 * left, a live deploy terminal on the right. It flows with the page rather than
 * pinning to the viewport — the terminals are clicked, and a scroll-driven frame
 * would move out from under the pointer.
 */
export function Act07Projects() {
  const p = useActProgress('07-projects')

  return (
    <ActShell actId="07-projects" complete={p >= 0.5}>
      <div className="relative mx-auto w-[min(94vw,88rem)] py-28">
        <div className="reveal-in">
          <Display
            eyebrow="selected work"
            serif="THINGS I HAVE"
            grotesk="SHIPPED"
            sub={`${projects.length} case studies — press START to deploy one.`}
            align="left"
            size="column"
          />
        </div>

        <div className="mt-16 grid gap-6">
          {projects.map((project) => (
            <article
              key={project.n}
              className="reveal-in grid gap-px border border-ramp-2 bg-ramp-2 lg:grid-cols-[1.15fr_1fr]"
            >
              <div className="flex flex-col bg-ramp-0 p-5 sm:p-7">
                <div className="aspect-[16/9] overflow-hidden border border-ramp-2 bg-ramp-1">
                  {project.image ? (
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

                <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.3em] text-ramp-5">
                  <span style={{ color: 'var(--tint-b)' }}>{project.n}</span>
                  <span className="mx-3 text-ramp-4">/</span>
                  {project.tech.slice(0, 3).join(' / ')}
                </p>

                <h3 className="mt-3 font-grotesk text-[clamp(1.8rem,3.6vw,3rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-ramp-8">
                  {project.name}
                </h3>

                <p className="mt-4 max-w-measure font-grotesk text-body leading-relaxed text-ramp-6">
                  {project.positioning}
                </p>

                <ul className="mt-5 space-y-1.5">
                  {project.pipeline.map((stage) => (
                    <li key={stage} className="flex gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-ramp-6">
                      <span style={{ color: 'var(--tint-b)' }}>•</span>
                      {stage}
                    </li>
                  ))}
                </ul>

                <div className="mt-auto flex flex-wrap gap-x-6 gap-y-2 border-t border-ramp-2 pt-5 font-mono text-[10px] uppercase tracking-[0.22em]">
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
                  <span className="text-ramp-4">{project.tech.slice(3).join(' · ')}</span>
                </div>
              </div>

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
                <ProjectTerminal project={project} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </ActShell>
  )
}

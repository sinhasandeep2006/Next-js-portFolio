import { identity, links } from '@/content/content'
import { SiteNav } from './SiteNav'

/**
 * The persistent header.
 *
 * Fixed rather than scrolled away: on a sixteen-act scroll the reader needs one
 * thing that never moves, a way to jump between chapters, and one way out to
 * the work. Below xl the chapter links collapse into a menu.
 */
export function SiteHeader() {
  return (
    <header className="site-header pointer-events-none fixed inset-x-0 top-0 z-40 transition-opacity duration-500">
      <div className="mx-auto flex w-[min(94vw,88rem)] items-center justify-between py-6">
        <p data-egg="name" className="pointer-events-auto flex select-none items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-ramp-7">
          {identity.name}
          <span aria-hidden="true" style={{ color: 'var(--tint-b)' }}>
            &#10022;
          </span>
          <span className="hidden text-ramp-5 sm:inline">{identity.role}</span>
        </p>

        <nav aria-label="Sections" className="flex items-center gap-6">
          <SiteNav />
        </nav>

        <div className="pointer-events-auto hidden items-center gap-6 sm:flex">
          <a
            href={links.resume}
            target="_blank"
            rel="noreferrer"
            data-cursor="view"
            className="font-grotesk text-[12px] font-medium text-ramp-6 transition-colors hover:text-ramp-8"
          >
            Résumé
          </a>
          <a
            href={links.github}
            target="_blank"
            rel="noreferrer"
            data-cursor="view"
            className="rounded-full border border-ramp-3 px-5 py-2 font-grotesk text-[12px] font-medium text-ramp-7 transition-colors hover:border-ramp-6 hover:text-ramp-8"
          >
            View the work
          </a>
          <a
            href={links.email}
            data-cursor="view"
            className="link-inline font-grotesk text-[12px] font-semibold text-ramp-8 underline underline-offset-[5px] transition-colors hover:text-ramp-6"
          >
            Contact
          </a>
        </div>
      </div>
    </header>
  )
}

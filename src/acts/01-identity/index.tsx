'use client'
import { useEffect, useState } from 'react'
import { ActShell } from '@/acts/ActShell'
import { Display } from '@/ui/Display'
import { identity, experience, links, stack } from '@/content/content'

/**
 * The four capability columns beneath the hero.
 *
 * Drawn from `stack` and `experience` rather than written out again, so the
 * opening screen cannot drift from the rest of the site.
 */
const COLUMNS = [
  { label: 'AI ENGINEERING', items: ['RAG PIPELINES', 'LLM WORKFLOWS', 'VECTOR SEARCH', 'n8n AUTOMATION'] },
  { label: 'FULL-STACK', items: ['TYPESCRIPT', 'REACT / NEXT.JS', 'NODE.JS / EXPRESS', 'PYTHON'] },
  { label: 'PLATFORM', items: ['DOCKER', 'AWS', 'CI / CD', 'REST APIS'] },
  { label: 'DATA', items: ['MONGODB', 'POSTGRESQL', 'SCHEMA DESIGN', 'RETRIEVAL'] },
]

/**
 * The opening screen.
 *
 * One full viewport: the name at display scale in the serif-over-grotesk
 * pairing the rest of the site uses, a short profile, and the capability grid.
 * Nothing moves except the ground behind it — the page has fifteen acts of
 * motion ahead, and starting still is what makes the first scroll land.
 */
export function Act01Identity() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const [first, last] = identity.name.split(' ')

  return (
    <ActShell actId="01-identity" complete={ready}>
      <div className="relative flex min-h-screen items-center overflow-hidden">
        <div
          className={`mx-auto w-[min(94vw,88rem)] pt-28 transition-opacity duration-700 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Display
            as="h1"
            size="hero"
            align="left"
            eyebrow={`Portfolio — ${new Date().getFullYear()}`}
            serif={first}
            grotesk={last}
            // The only heading on the site that arrives on load rather than on
            // scroll, so it runs on a clock instead of being scrubbed.
            t={ready ? 1 : 0}
            transitionMs={1100}
          />

          <div className="mt-14 grid gap-x-10 gap-y-12 border-t border-ramp-2 pt-10 lg:grid-cols-[22rem_1fr]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-ramp-5">
                Profile
              </p>
              <p className="mt-5 max-w-[26rem] font-grotesk text-body leading-relaxed text-ramp-6">
                {experience[0].role} at {experience[0].company}, building
                AI-assisted internal tooling across {stack.length} technologies
                &mdash; retrieval pipelines, automation, and the full-stack
                applications they run inside.
              </p>

              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2">
                {(['github', 'linkedin', 'medium', 'leetcode'] as const).map((k) => (
                  <li key={k}>
                    <a
                      href={links[k]}
                      target="_blank"
                      rel="noreferrer"
                      data-cursor="view"
                      className="link-inline font-mono text-[10px] uppercase tracking-[0.24em] text-ramp-5 underline-offset-[6px] transition-colors hover:underline"
                      style={{ textDecorationColor: 'var(--tint-b)' }}
                    >
                      {k}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-px bg-ramp-2 lg:grid-cols-4">
              {COLUMNS.map((col) => (
                <div key={col.label} className="bg-ramp-0/60 p-6 backdrop-blur-sm">
                  <p
                    className="font-mono text-[10px] uppercase tracking-[0.22em]"
                    style={{ color: 'var(--tint-b)' }}
                  >
                    {col.label}
                  </p>
                  <ul className="mt-4 space-y-1.5">
                    {col.items.map((item) => (
                      <li
                        key={item}
                        className="font-grotesk text-[12px] font-semibold tracking-[0.02em] text-ramp-7"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap lg:block font-mono text-[10px] uppercase tracking-[0.28em] text-ramp-5">
          {identity.scrollPrompt}
          <span className="ml-3 inline-block animate-[breathe_2.4s_ease-in-out_infinite]">
            &darr;
          </span>
        </p>
      </div>
    </ActShell>
  )
}

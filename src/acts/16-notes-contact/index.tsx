'use client'
import { ActShell } from '@/acts/ActShell'
import { ActIntro } from '@/ui/ActIntro'
import { Display } from '@/ui/Display'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'
import { fieldNotes, identity, links } from '@/content/content'

/**
 * The closing act, in two halves.
 *
 * The registry gives this act two chapter segments split at 0.55, and the
 * halves here are cut on the same number — field notes below that, contact
 * above it — so the chapter indicator and the content can never disagree.
 */
const SPLIT = 0.55

export function Act16NotesContact() {
  const p = useActProgress('16-notes-contact')
  const notesT = reveal(p, 0.24, SPLIT)
  // Ends by 0.72: this is the last act, so the page stops scrolling at
  // p = 300 / (300 + 100) = 0.75, and a later end left contact half-faded.
  const contactT = reveal(p, SPLIT, 0.72)
  const inContact = p >= SPLIT

  return (
    <ActShell actId="16-notes-contact" complete={p >= 0.98}>
      {/* Nav target for CONTACT: the contact half is fully in at p=0.72, i.e.
          188vh into this 300vh act (p spans height + one viewport). */}
      <span id="contact" aria-hidden="true" className="absolute left-0 top-[188vh]" />
      <div className="sticky top-0 h-screen overflow-hidden">
        {/* FIELD NOTES */}
        <div
          className="absolute inset-0 flex items-center justify-center px-[4vw]"
          style={{
            opacity: inContact ? 0 : 1,
            transition: 'opacity 400ms ease',
            pointerEvents: inContact ? 'none' : 'auto',
          }}
        >
          <div className="w-[min(94vw,64rem)]">
            <ActIntro
              eyebrow="field notes"
              serif="WHAT I HAVE"
              grotesk="WRITTEN"
              progress={p}
              out={0.24}
            />

            <ol
              className="pt-[38vh]"
              style={{ opacity: reveal(p, 0.2, 0.26) }}
            >
              {fieldNotes.map((note, i) => {
                const t = reveal(notesT, i * 0.18, i * 0.18 + 0.3)
                const row = (
                  <>
                    <span className="font-mono text-[10px] tracking-[0.24em] text-ramp-4">
                      {note.n}
                    </span>
                    <span className="font-grotesk text-[clamp(1rem,2.4vw,1.7rem)] font-semibold tracking-[-0.02em] text-ramp-8">
                      {note.title}
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.2em] text-ramp-4">
                      {note.url ? 'READ →' : 'SOON'}
                    </span>
                  </>
                )
                return (
                  <li
                    key={note.n}
                    className="border-b border-ramp-2 first:border-t"
                    style={{ opacity: t, transform: `translateY(${(1 - t) * 1.5}rem)` }}
                  >
                    {note.url ? (
                      <a
                        href={note.url}
                        target="_blank"
                        rel="noreferrer"
                        data-cursor="view"
                        className="grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-5 py-5 transition-colors hover:text-ramp-8"
                      >
                        {row}
                      </a>
                    ) : (
                      <div className="grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-5 py-5">
                        {row}
                      </div>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        </div>

        {/* CONTACT */}
        <div
          className="absolute inset-0 flex items-center justify-center px-[4vw]"
          style={{
            opacity: contactT,
            pointerEvents: inContact ? 'auto' : 'none',
          }}
        >
          <div className="w-[min(94vw,72rem)] text-center">
            <Display
              eyebrow="sandeep@portfolio:~$ ./connect"
              serif={'LET’S BUILD'}
              grotesk="SOMETHING"
              t={contactT}
            />

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
              <a
                href={links.email}
                data-cursor="view"
                className="inline-block border px-9 py-4 font-grotesk text-[14px] font-semibold transition-colors"
                style={{ borderColor: 'var(--tint-b)', color: 'var(--color-ramp-8)' }}
              >
                Start a conversation
              </a>
              <a
                href={links.resume}
                target="_blank"
                rel="noreferrer"
                data-cursor="view"
                className="link-inline font-grotesk text-[14px] font-medium text-ramp-6 underline underline-offset-[6px] transition-colors hover:text-ramp-8"
              >
                Download the CV
              </a>
            </div>

            <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3">
              {(['github', 'linkedin', 'medium', 'leetcode'] as const).map((k) => (
                <li key={k}>
                  <a
                    href={links[k]}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="view"
                    className="link-inline font-mono text-[10px] uppercase tracking-[0.24em] text-ramp-5 underline-offset-[6px] transition-colors hover:text-ramp-8 hover:underline"
                  >
                    {k}
                  </a>
                </li>
              ))}
            </ul>

            <p className="mt-16 font-mono text-[10px] uppercase tracking-[0.3em] text-ramp-4">
              {identity.closing}
            </p>
          </div>
        </div>
      </div>
    </ActShell>
  )
}

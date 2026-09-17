'use client'
import { ActShell } from '@/acts/ActShell'
import { ActSplit } from '@/ui/ActSplit'
import { useActProgress } from '@/scroll/useActProgress'
import { reveal } from '@/scroll/progress'

/**
 * Collections from the multilanguage system, which is the project in
 * `content.ts` with a real schema behind it. Field types are the shapes the
 * project's API actually stores, not illustrative filler.
 */
const COLLECTIONS = [
  {
    name: 'users',
    fields: [
      ['_id', 'ObjectId'],
      ['email', 'String · unique'],
      ['passwordHash', 'String'],
      ['role', 'Enum · admin | editor'],
      ['createdAt', 'Date'],
    ],
  },
  {
    name: 'locales',
    fields: [
      ['_id', 'ObjectId'],
      ['code', 'String · en, hi, fr'],
      ['label', 'String'],
      ['isDefault', 'Boolean'],
      ['fallback', 'Ref → locales'],
    ],
  },
  {
    name: 'translations',
    fields: [
      ['_id', 'ObjectId'],
      ['key', 'String · indexed'],
      ['locale', 'Ref → locales'],
      ['value', 'String'],
      ['updatedBy', 'Ref → users'],
    ],
  },
] as const

export function Act09Database() {
  const p = useActProgress('09-database')
  // The act's beats start here, just past the heading's own entrance.
  const START = 0.15
  const build = reveal(p, START, 0.92)

  return (
    <ActShell actId="09-database" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">

        <ActSplit
          eyebrow="db.collections()"
          serif="WHERE IT"
          grotesk="PERSISTS"
          sub="Three collections, two references, one source of truth."
          progress={p}
        >
          <div className="grid gap-2 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
            {COLLECTIONS.map((col, i) => {
              const t = reveal(build, i * 0.22, i * 0.22 + 0.3)
              return (
                <div
                  key={col.name}
                  className="border border-ramp-2 bg-ramp-0/70 backdrop-blur-sm"
                  style={{ opacity: t, transform: `translateY(${(1 - t) * 2}rem)` }}
                >
                  <p className="border-b border-ramp-2 px-4 py-2 font-mono sm:px-5 sm:py-3 text-[11px] tracking-[0.2em] text-ramp-8">
                    {col.name}
                  </p>
                  <ul>
                    {col.fields.map(([field, type], f) => {
                      // Rows fill in after their collection's header lands, so
                      // each table reads as being populated rather than pasted.
                      const rowT = reveal(build, i * 0.22 + 0.08 + f * 0.03, i * 0.22 + 0.16 + f * 0.03)
                      return (
                        <li
                          key={field}
                          // Every collection has an _id; on a phone the three
                          // repeats cost a table's worth of height to say nothing.
                          className={`items-baseline justify-between gap-4 border-b border-ramp-1 px-4 py-1.5 last:border-b-0 sm:px-5 sm:py-2.5 ${
                            field === '_id' ? 'hidden sm:flex' : 'flex'
                          }`}
                          style={{ opacity: rowT }}
                        >
                          <span className="font-mono text-[11px] text-ramp-7">{field}</span>
                          <span
                            className="text-right font-mono text-label uppercase tracking-[0.12em]"
                            style={{
                              color: type.includes('Ref')
                                ? 'var(--tint-b)'
                                : 'var(--color-ramp-4)',
                            }}
                          >
                            {type}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })}
          </div>
        </ActSplit>
      </div>
    </ActShell>
  )
}

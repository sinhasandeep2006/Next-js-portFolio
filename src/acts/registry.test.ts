import { describe, it, expect } from 'vitest'
import { ACTS, CHAPTER_LABELS, chapterFor } from './registry'

describe('act registry', () => {
  it('has sixteen acts', () => {
    expect(ACTS).toHaveLength(16)
  })

  it('is ordered without gaps', () => {
    ACTS.forEach((a, i) => expect(a.order).toBe(i + 1))
  })

  it('has unique ids', () => {
    expect(new Set(ACTS.map((a) => a.id)).size).toBe(16)
  })

  it('gives every act a positive height', () => {
    for (const a of ACTS) expect(a.heightVh).toBeGreaterThan(0)
  })

  it('starts every act chapter list at progress 0', () => {
    for (const a of ACTS) expect(a.chapters[0].from).toBe(0)
  })

  it('references only known chapter labels', () => {
    for (const a of ACTS) {
      for (const c of a.chapters) expect(CHAPTER_LABELS[c.id]).toBeDefined()
    }
  })

  it('orders chapter segments ascending within an act', () => {
    for (const a of ACTS) {
      for (let i = 1; i < a.chapters.length; i++) {
        expect(a.chapters[i].from).toBeGreaterThan(a.chapters[i - 1].from)
      }
    }
  })

  it('covers all nine chapters exactly once in order', () => {
    const seen: string[] = []
    for (const a of ACTS) {
      for (const c of a.chapters) if (!seen.includes(c.id)) seen.push(c.id)
    }
    expect(seen).toEqual([
      'IDENTITY',
      'EXPERIENCE',
      'WORK',
      'SYSTEM',
      'BUILD',
      'DEPLOY',
      'STACK',
      'NOTES',
      'CONTACT',
    ])
  })

  it('numbers chapter labels 01 through 09 in declaration order', () => {
    const ns = Object.values(CHAPTER_LABELS).map((c) => c.n)
    expect(ns).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09'])
  })
})

describe('chapterFor', () => {
  it('maps the opening acts to chapter 01', () => {
    expect(chapterFor('01-identity', 0)).toEqual({ n: '01', label: 'IDENTITY' })
    expect(chapterFor('05-shatter', 0.9)).toEqual({ n: '01', label: 'IDENTITY' })
  })

  it('maps the deploy act to chapter 06', () => {
    expect(chapterFor('13-deploy', 0.4)).toEqual({ n: '06', label: 'DEPLOY' })
  })

  it('advances the indicator partway through the final act', () => {
    expect(chapterFor('16-notes-contact', 0.2).label).toBe('NOTES')
    expect(chapterFor('16-notes-contact', 0.8).label).toBe('CONTACT')
  })

  it('falls back to chapter 01 for an unknown act rather than throwing', () => {
    expect(chapterFor('does-not-exist', 0).n).toBe('01')
  })
})

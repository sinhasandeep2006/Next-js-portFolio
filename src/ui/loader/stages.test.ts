import { describe, it, expect } from 'vitest'
import { stageAt, wordIndexAt } from './progress'
import { loaderStages, loaderPhrase, stack } from '@/content/content'

describe('loaderStages content', () => {
  it('starts at zero so a stage always shows', () => {
    expect(loaderStages[0].at).toBe(0)
  })

  it('ascends without repeating a threshold', () => {
    for (let i = 1; i < loaderStages.length; i++) {
      expect(loaderStages[i].at).toBeGreaterThan(loaderStages[i - 1].at)
    }
  })

  it('completes before the counter does, so the last stage is seen', () => {
    expect(loaderStages.at(-1)!.at).toBeLessThan(100)
  })

  it('derives the stack figure from the real stack rather than a literal', () => {
    expect(loaderStages.find((s) => s.label === 'STACK')!.value).toBe(String(stack.length))
  })
})

describe('stageAt', () => {
  it('returns the first stage at zero', () => {
    expect(stageAt(0, loaderStages).label).toBe('IDENTITY')
  })

  it('returns the last stage at completion', () => {
    expect(stageAt(100, loaderStages).label).toBe('SYSTEM')
  })

  it('only ever advances as the count rises', () => {
    let seen = -1
    for (let n = 0; n <= 100; n++) {
      const idx = loaderStages.indexOf(stageAt(n, loaderStages))
      expect(idx).toBeGreaterThanOrEqual(seen)
      seen = idx
    }
  })

  it('handles a single-stage list', () => {
    expect(stageAt(50, [{ at: 0, label: 'ONLY' }]).label).toBe('ONLY')
  })
})

describe('loaderPhrase content', () => {
  it('has a prefix and at least two words to roll between', () => {
    expect(loaderPhrase.prefix).toBeTruthy()
    expect(loaderPhrase.words.length).toBeGreaterThanOrEqual(2)
  })

  it('ends every clause with a full stop, as the band expects', () => {
    for (const w of loaderPhrase.words) expect(w.endsWith('.')).toBe(true)
  })

  it('has no duplicate words', () => {
    expect(new Set(loaderPhrase.words).size).toBe(loaderPhrase.words.length)
  })
})

describe('wordIndexAt', () => {
  const n = loaderPhrase.words.length

  it('starts on the first word', () => {
    expect(wordIndexAt(0, n)).toBe(0)
  })

  it('settles on the last word at completion', () => {
    expect(wordIndexAt(100, n)).toBe(n - 1)
  })

  it('never rolls backwards', () => {
    let prev = -1
    for (let c = 0; c <= 100; c++) {
      const i = wordIndexAt(c, n)
      expect(i).toBeGreaterThanOrEqual(prev)
      prev = i
    }
  })

  it('shows every word across a full count', () => {
    const seen = new Set<number>()
    for (let c = 0; c <= 100; c++) seen.add(wordIndexAt(c, n))
    expect(seen.size).toBe(n)
  })

  it('stays in range for out-of-bounds and NaN counts', () => {
    for (const c of [-40, 0, 100, 1000, NaN]) {
      const i = wordIndexAt(c, n)
      expect(i).toBeGreaterThanOrEqual(0)
      expect(i).toBeLessThan(n)
    }
  })

  it('returns zero when there are no words rather than -1', () => {
    expect(wordIndexAt(50, 0)).toBe(0)
  })
})

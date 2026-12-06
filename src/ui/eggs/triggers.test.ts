import { describe, it, expect } from 'vitest'
import { pushKey } from './triggers'

const type = (s: string) => {
  let buf = ''
  const hits: string[] = []
  for (const k of s) {
    const r = pushKey(buf, k)
    buf = r.buf
    if (r.hit) hits.push(r.hit)
  }
  return hits
}

describe('easter-egg triggers', () => {
  it('fires on the typed phrase, case-insensitively, amid other keys', () => {
    expect(type('xxDePlOy')).toEqual(['deploy'])
    expect(type('hello sudo rm -rf /')).toEqual(['rmrf'])
  })

  it('ignores near misses and non-character keys', () => {
    expect(type('deplo y')).toEqual([])
    expect(pushKey('deplo', 'Shift')).toEqual({ buf: 'deplo', hit: null })
  })

  it('resets after a hit so it fires once per phrase', () => {
    expect(type('deploydeploy')).toEqual(['deploy', 'deploy'])
  })
})

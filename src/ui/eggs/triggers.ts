export type Trigger = 'deploy' | 'rmrf'

const WORDS: [string, Trigger][] = [
  ['sudo rm -rf /', 'rmrf'],
  ['deploy', 'deploy'],
]

/** Appends a typed key to the rolling buffer and reports a completed trigger phrase. */
export function pushKey(buf: string, key: string): { buf: string; hit: Trigger | null } {
  if (key.length !== 1) return { buf, hit: null }
  const next = (buf + key.toLowerCase()).slice(-20)
  const match = WORDS.find(([w]) => next.endsWith(w))
  return match ? { buf: '', hit: match[1] } : { buf: next, hit: null }
}

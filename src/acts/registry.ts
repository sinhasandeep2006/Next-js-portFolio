import { segmentAt } from '@/scroll/progress'

export type ChapterSegment = { id: string; from: number }

export type ActMeta = {
  id: string
  order: number
  /** Scroll length of the act, in viewport heights. Tuned during calibration. */
  heightVh: number
  chapters: readonly ChapterSegment[]
}

export const CHAPTER_LABELS: Record<string, { n: string; label: string }> = {
  IDENTITY: { n: '01', label: 'IDENTITY' },
  EXPERIENCE: { n: '02', label: 'EXPERIENCE' },
  WORK: { n: '03', label: 'WORK' },
  SYSTEM: { n: '04', label: 'SYSTEM' },
  BUILD: { n: '05', label: 'BUILD' },
  DEPLOY: { n: '06', label: 'DEPLOY' },
  STACK: { n: '07', label: 'STACK' },
  NOTES: { n: '08', label: 'NOTES' },
  CONTACT: { n: '09', label: 'CONTACT' },
}

const one = (id: string): readonly ChapterSegment[] => [{ id, from: 0 }]

/**
 * The narrative, in order. Reordering it is an edit to this array; no JSX moves.
 *
 * Heights past the identity sequence are dwell, not runway: each of those acts
 * holds its heading and its content in one frame and several play on their own
 * clock, so scroll length buys reading time rather than animation frames.
 *
 * Acts are not chapters: the design calls for nine chapters across sixteen
 * acts, so several acts share one, and the final act carries two because its
 * field-notes and contact halves are one continuous sequence.
 */
export const ACTS: readonly ActMeta[] = [
  { id: '01-identity', order: 1, heightVh: 100, chapters: one('IDENTITY') },
  { id: '02-initialization', order: 2, heightVh: 150, chapters: one('IDENTITY') },
  { id: '03-data', order: 3, heightVh: 250, chapters: one('IDENTITY') },
  { id: '04-portrait', order: 4, heightVh: 250, chapters: one('IDENTITY') },
  { id: '05-shatter', order: 5, heightVh: 200, chapters: one('IDENTITY') },
  // ~100vh of pinned dwell per role, so every role gets a full read.
  { id: '06-experience', order: 6, heightVh: 450, chapters: one('EXPERIENCE') },
  // Flows with its content (one card per project), so this is only a floor.
  { id: '07-projects', order: 7, heightVh: 100, chapters: one('WORK') },
  { id: '08-under-the-hood', order: 8, heightVh: 160, chapters: one('SYSTEM') },
  { id: '09-database', order: 9, heightVh: 160, chapters: one('SYSTEM') },
  { id: '10-rag', order: 10, heightVh: 200, chapters: one('SYSTEM') },
  { id: '11-git', order: 11, heightVh: 160, chapters: one('BUILD') },
  { id: '12-build-log', order: 12, heightVh: 150, chapters: one('BUILD') },
  { id: '13-deploy', order: 13, heightVh: 200, chapters: one('DEPLOY') },
  { id: '14-machine', order: 14, heightVh: 160, chapters: one('STACK') },
  { id: '15-tech-field', order: 15, heightVh: 160, chapters: one('STACK') },
  {
    id: '16-notes-contact',
    order: 16,
    heightVh: 300,
    chapters: [
      { id: 'NOTES', from: 0 },
      { id: 'CONTACT', from: 0.55 },
    ],
  },
]

const BY_ID = new Map(ACTS.map((a) => [a.id, a]))

export function chapterFor(actId: string, progress: number) {
  const act = BY_ID.get(actId)
  if (!act) return CHAPTER_LABELS.IDENTITY
  return CHAPTER_LABELS[segmentAt(progress, act.chapters)]
}

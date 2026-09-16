export type Experience = {
  n: string
  company: string
  role: string
  duration: string
  summary: string
  responsibilities: string[]
  tech: string[]
}

export type Project = {
  n: string
  name: string
  positioning: string
  tech: string[]
  /** Stage labels shown in the case study, e.g. Resume → Analysis → ... */
  pipeline: string[]
  liveUrl: string | null
  sourceUrl: string | null
  /** A second repository, where the project splits front end from back end. */
  backendUrl: string | null
  /** Card screenshot. Null renders a titled placeholder. */
  image: string | null
  /** Played in the terminal after a deploy when there is no liveUrl. */
  video: string | null
}

export type BuildLogTile = {
  label: string
  webm: string | null
  mp4: string | null
  poster: string
}

export type FieldNote = { n: string; title: string; url: string | null }

export type HealthRow = { label: string; status: 'ONLINE' | 'DEGRADED' | 'OFFLINE' }

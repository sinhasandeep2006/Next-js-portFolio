import { describe, it, expect } from 'vitest'
import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  identity, experience, projects, stack, fieldNotes, links, buildLog, scripts, healthStatus,
} from './content'

describe('content', () => {
  it('names the subject', () => {
    expect(identity.name).toBe('SANDEEP SINHA')
    expect(identity.role).toBe('SOFTWARE ENGINEER')
  })

  it('carries at least one experience entry with required fields', () => {
    expect(experience.length).toBeGreaterThan(0)
    for (const e of experience) {
      expect(e.company).toBeTruthy()
      expect(e.role).toBeTruthy()
      expect(e.duration).toBeTruthy()
      expect(e.tech.length).toBeGreaterThan(0)
      expect(e.responsibilities.length).toBeGreaterThan(0)
    }
  })

  it('leads with the multilanguage system and numbers projects in order', () => {
    expect(projects[0].name).toBe('MULTILANGUAGE SYSTEM')
    expect(projects.map((p) => p.n)).toEqual(
      projects.map((_, i) => String(i + 1).padStart(2, '0')),
    )
  })

  it('points every project screenshot at a file that exists', () => {
    for (const p of projects) {
      if (p.image) expect(existsSync(join(process.cwd(), 'public', p.image)), p.image).toBe(true)
    }
  })

  it('gives every project a non-empty tech list and pipeline', () => {
    for (const p of projects) {
      expect(p.tech.length).toBeGreaterThan(0)
      expect(p.pipeline.length).toBeGreaterThan(0)
    }
  })

  it('carries six build-log tiles in order', () => {
    expect(buildLog).toHaveLength(6)
    expect(buildLog.map(b => b.label)).toEqual([
      'TERMINAL', 'DOCKER', 'API', 'DATABASE', 'AI / RAG', 'CI/CD',
    ])
  })

  it('gives every build-log tile a poster so nothing downloads eagerly', () => {
    for (const b of buildLog) expect(b.poster).toBeTruthy()
  })

  it('carries a deploy script that fails before it succeeds', () => {
    const kinds = scripts.deploy.map(s => s.t)
    const failAt = kinds.indexOf('fail')
    expect(failAt).toBeGreaterThan(-1)
    expect(kinds.lastIndexOf('ok')).toBeGreaterThan(failAt)
  })

  it('ends the deploy script with the online state', () => {
    expect(scripts.deploy.at(-1)).toMatchObject({ t: 'ok', text: 'APPLICATION ONLINE' })
  })

  it('fails the deploy exactly once, so retry always resolves', () => {
    expect(scripts.deploy.filter(s => s.t === 'fail')).toHaveLength(1)
  })

  it('carries a contact script prompting for name, email and message', () => {
    const fields = scripts.contact
      .filter(s => s.t === 'prompt')
      .map(s => (s as { field: string }).field)
    expect(fields).toEqual(['NAME', 'EMAIL', 'MESSAGE'])
  })

  it('describes every easter-egg command', () => {
    const cmds = scripts.eggCommands
    for (const key of Object.keys(cmds)) expect(cmds[key].description).toBeTruthy()
    expect(Object.keys(cmds)).toContain('projects')
    expect(Object.keys(cmds)).toContain('help')
  })

  it('carries the four required links', () => {
    for (const k of ['github', 'linkedin', 'medium', 'email'] as const) {
      expect(links[k]).toBeTruthy()
    }
  })

  it('points every profile link at a real destination, not a placeholder', () => {
    for (const [k, url] of Object.entries(links)) {
      expect(url, `${k} is still a placeholder`).not.toMatch(
        /example\.com|\/in\/$|github\.com\/$|medium\.com\/$/,
      )
    }
  })

  it('serves a CV that actually exists on disk', () => {
    // The link is a static path, so a typo here is a 404 that nothing else in
    // the suite would catch — and it is the one link a recruiter follows.
    expect(links.resume.startsWith('/')).toBe(true)
    const file = join(process.cwd(), 'public', links.resume.replace(/^\//, ''))
    expect(existsSync(file), `${links.resume} is not in public/`).toBe(true)
    expect(statSync(file).size).toBeGreaterThan(1024)
  })

  it('numbers field notes with padded ordinals', () => {
    expect(fieldNotes.length).toBeGreaterThan(0)
    fieldNotes.forEach((n, i) => expect(n.n).toBe(String(i + 1).padStart(2, '0')))
  })

  it('carries a technology stack', () => {
    expect(stack.length).toBeGreaterThanOrEqual(8)
  })

  it('carries health rows with a valid status each', () => {
    expect(healthStatus.length).toBeGreaterThan(0)
    for (const r of healthStatus) {
      expect(['ONLINE', 'DEGRADED', 'OFFLINE']).toContain(r.status)
    }
  })
})

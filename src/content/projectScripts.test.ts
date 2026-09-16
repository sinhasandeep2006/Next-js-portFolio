import { describe, it, expect } from 'vitest'
import { projects, projectScripts } from './content'
import { scrubTo } from '@/ui/terminal/runtime'

describe('project terminal scripts', () => {
  for (const project of projects) {
    it(`deploys ${project.name} to success and finishes`, () => {
      const s = scrubTo(projectScripts(project).deploy, 30_000)
      expect(s.done).toBe(true)
      expect(s.lines.some((l) => l.kind === 'ok' && l.text === 'DEPLOYMENT SUCCESSFUL')).toBe(true)
    })

    it(`shows ${project.name}'s error log with a failure and runs to the end`, () => {
      const s = scrubTo(projectScripts(project).error, 30_000, 900)
      expect(s.done).toBe(true)
      expect(s.lines.some((l) => l.kind === 'fail')).toBe(true)
    })
  }
})

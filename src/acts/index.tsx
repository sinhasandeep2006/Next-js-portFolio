'use client'
import { Act01Identity } from './01-identity'
import { Act02Initialization } from './02-initialization'
import { Act03Data } from './03-data'
import { Act04Portrait } from './04-portrait'
import { Act05Shatter } from './05-shatter'
import { Act06Experience } from './06-experience'
import { Act07Projects } from './07-projects'
import { Act08UnderTheHood } from './08-under-the-hood'
import { Act09Database } from './09-database'
import { Act10Rag } from './10-rag'
import { Act11Git } from './11-git'
import { Act12BuildLog } from './12-build-log'
import { Act13Deploy } from './13-deploy'
import { Act14Machine } from './14-machine'
import { Act15TechField } from './15-tech-field'
import { Act16NotesContact } from './16-notes-contact'

/**
 * The narrative, in order. registry.ts remains the authority on order, scroll
 * length and chapter mapping; this file only mounts them.
 */
export function Acts() {
  return (
    <>
      <Act01Identity />
      <Act02Initialization />
      <Act03Data />
      <Act04Portrait />
      <Act05Shatter />
      <Act06Experience />
      <Act07Projects />
      <Act08UnderTheHood />
      <Act09Database />
      <Act10Rag />
      <Act11Git />
      <Act12BuildLog />
      <Act13Deploy />
      <Act14Machine />
      <Act15TechField />
      <Act16NotesContact />
    </>
  )
}

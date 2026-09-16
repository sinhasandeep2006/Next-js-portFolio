import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { disposeObject } from './dispose'

const makeMesh = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())

describe('disposeObject', () => {
  it('disposes a single mesh', () => {
    const counts = disposeObject(makeMesh())
    expect(counts.geometries).toBe(1)
    expect(counts.materials).toBe(1)
  })

  it('walks nested children', () => {
    const root = new THREE.Group()
    const a = makeMesh()
    a.add(makeMesh())
    root.add(a)
    const counts = disposeObject(root)
    expect(counts.geometries).toBe(2)
    expect(counts.materials).toBe(2)
  })

  it('handles a material array without double counting', () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), [
      new THREE.MeshBasicMaterial(),
      new THREE.MeshBasicMaterial(),
    ])
    expect(disposeObject(mesh).materials).toBe(2)
  })

  it('disposes textures attached to materials', () => {
    const mat = new THREE.MeshBasicMaterial({ map: new THREE.Texture() })
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), mat)
    expect(disposeObject(mesh).textures).toBe(1)
  })

  it('does not double-dispose a material shared by two meshes', () => {
    const shared = new THREE.MeshBasicMaterial()
    const root = new THREE.Group()
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), shared))
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), shared))
    expect(disposeObject(root).materials).toBe(1)
  })

  it('does not throw on an empty group', () => {
    expect(() => disposeObject(new THREE.Group())).not.toThrow()
  })

  it('is idempotent - a second pass disposes nothing new', () => {
    const mesh = makeMesh()
    disposeObject(mesh)
    expect(disposeObject(mesh).geometries).toBe(0)
  })
})

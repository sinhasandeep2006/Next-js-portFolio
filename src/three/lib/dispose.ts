import * as THREE from 'three'

const DISPOSED = Symbol('disposed')
type Marked = { [DISPOSED]?: true }

/**
 * Recursively releases GPU resources held by a subtree.
 *
 * Lazy scenes unmount as the visitor scrolls past; without this the WebGL
 * context accumulates buffers until the browser drops it. The Playwright suite
 * asserts the live context count does not climb across a full scroll.
 */
export function disposeObject(root: THREE.Object3D) {
  let geometries = 0
  let materials = 0
  let textures = 0

  const disposeMaterial = (m: THREE.Material) => {
    const marked = m as THREE.Material & Marked
    if (marked[DISPOSED]) return
    for (const value of Object.values(m)) {
      if (value instanceof THREE.Texture) {
        const t = value as THREE.Texture & Marked
        if (!t[DISPOSED]) {
          t.dispose()
          t[DISPOSED] = true
          textures++
        }
      }
    }
    m.dispose()
    marked[DISPOSED] = true
    materials++
  }

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh & Marked
    if (mesh.geometry) {
      const g = mesh.geometry as THREE.BufferGeometry & Marked
      if (!g[DISPOSED]) {
        g.dispose()
        g[DISPOSED] = true
        geometries++
      }
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      mats.forEach(disposeMaterial)
    }
  })

  return { geometries, materials, textures }
}

import '@testing-library/jest-dom/vitest'

/**
 * jsdom implements neither observer API, and components under test register
 * both. Stubbing them once here keeps the stub out of every individual test
 * file.
 */
class StubObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

globalThis.ResizeObserver ??= StubObserver as unknown as typeof ResizeObserver
globalThis.IntersectionObserver ??=
  StubObserver as unknown as typeof IntersectionObserver

// jsdom has no matchMedia; components read it to pick a tier and to honour
// reduced-motion. Default to desktop, motion allowed — individual tests
// override this when they need the other branch.
globalThis.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false,
})) as unknown as typeof matchMedia

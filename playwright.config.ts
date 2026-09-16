import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  // One worker, always. Every spec drives the same dev server and screenshots a
  // page running WebGL; two workers compete for that one server and for the GPU,
  // and the specs start timing out for reasons that have nothing to do with the
  // code under test.
  workers: 1,
  use: { baseURL: 'http://localhost:3000' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 180_000,
  },
})

import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4173' },
  webServer: [
    {
      command: 'npx vite build && npx vite preview --port 4173 --strictPort',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
    },
    // The permanent version of GitHub Pages: static.spec.ts plays it.
    {
      command:
        'npm run build:static -- --outDir dist-static && npx vite preview --mode static --base=/no-caigas/ --outDir dist-static --port 4174 --strictPort',
      url: 'http://localhost:4174/no-caigas/',
      reuseExistingServer: !process.env.CI,
    },
  ],
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
})

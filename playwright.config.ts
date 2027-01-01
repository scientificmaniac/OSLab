import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:4173/',
    channel: process.env.OSLAB_EXECUTABLE_PATH ? undefined : process.env.OSLAB_BROWSER || 'chrome',
    launchOptions: { executablePath: process.env.OSLAB_EXECUTABLE_PATH },
    viewport: { width: 1440, height: 960 },
    screenshot: 'only-on-failure',
  },
  globalSetup: './tests/serve.ts',
  workers: 2,
})

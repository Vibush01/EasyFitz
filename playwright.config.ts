import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:3017'

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL, channel: 'chrome' },
  webServer: {
    command: 'npm start',
    env: { NODE_ENV: 'test', PORT: '3017', DATABASE_MODE: 'demo', MONGODB_URI: '' },
    url: baseURL + '/health/ready',
    timeout: 180_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
})

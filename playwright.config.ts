import { defineConfig } from '@playwright/test'

const origin = (port: number) => 'http://127.0.0.1:' + port
const chat = /chat\.spec\.ts$/

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    channel: 'chrome',
    // Headless macOS runs can lose the hardware display link mid-test.
    launchOptions: process.platform === 'darwin' ? { args: ['--disable-gpu', '--disable-gpu-vsync'] } : {},
  },
  workers: 3,
  // Give live chat its own disposable replica and real login rate limits.
  projects: [
    { name: 'workspace', testIgnore: chat, use: { baseURL: origin(3017) } },
    { name: 'chat', testMatch: chat, use: { baseURL: origin(39178) } },
  ],
  webServer: [3017, 39178].map(port => ({
    command: 'npm start',
    env: { NODE_ENV: 'test', PORT: String(port), DATABASE_MODE: 'demo', MONGODB_URI: '',
      EFT_CHAT_TEST: port === 39178 ? '1' : '0' },
    url: origin(port) + '/health/ready',
    timeout: 180_000,
    gracefulShutdown: { signal: 'SIGTERM' as const, timeout: 10_000 },
  })),
})

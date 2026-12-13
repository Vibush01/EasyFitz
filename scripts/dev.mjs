import { spawn } from 'node:child_process'
import { createServer } from 'vite'

const web = await createServer({ root: 'apps/web' })
await web.listen()
web.printUrls()

const api = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts', '--dev'], {
  cwd: 'apps/api',
  env: process.argv.includes('--demo')
    ? { ...process.env, DATABASE_MODE: 'demo', MONGODB_URI: '' }
    : process.env,
  stdio: 'inherit',
})
const shutdown = () => api.kill('SIGTERM')
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
api.on('exit', async (code) => {
  await web.close()
  process.exitCode = code ?? 0
})

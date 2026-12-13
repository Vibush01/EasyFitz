import { spawn } from 'node:child_process'
import { createServer as createSocket } from 'node:net'
import { createServer } from 'vite'

// Keep the API port reserved while Vite selects its own port and reads PORT
// for both proxies. Never attach a new frontend to an unrelated listener.
async function reserveApiPort(start) {
  if (!Number.isInteger(start) || start < 1 || start > 65535) {
    throw new Error('PORT must be a number from 1 to 65535.')
  }
  for (let port = start; port <= 65535; port++) {
    const socket = createSocket(connection => connection.destroy())
    try {
      await new Promise((resolve, reject) => {
        socket.once('error', reject)
        socket.listen(port, '127.0.0.1', resolve)
      })
      return { socket, port }
    } catch (error) {
      if (error.code !== 'EADDRINUSE') throw error
    }
  }
  throw new Error('No API port available. Set PORT to a lower free port.')
}

const requested = Number(process.env.PORT ?? 3001)
const { socket, port } = await reserveApiPort(requested)
if (port !== requested) console.log('API port %d is busy. Using %d.', requested, port)
process.env.PORT = String(port)
const web = await createServer({ root: 'apps/web', server: { port: 5173, strictPort: false } })
await web.listen()
const webPort = web.httpServer.address().port
web.printUrls()

await new Promise(resolve => socket.close(resolve))
const api = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts', '--dev'], {
  cwd: 'apps/api',
  env: {
    ...process.env,
    EFT_DEV_WEB_PORT: String(webPort),
    ...(process.argv.includes('--demo') && { DATABASE_MODE: 'demo', MONGODB_URI: '' }),
  },
  stdio: 'inherit',
})
const shutdown = () => api.kill('SIGTERM')
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
api.on('exit', async (code) => {
  await web.close()
  process.exitCode = code ?? 0
})

import { fileURLToPath } from 'node:url'
import { createApi } from './modules/identity/routes.js'
import { createApp } from './app.js'
import { loadServerConfig } from './config/env.js'
import { connectDatabase } from './db/connection.js'

const { port, uri, mode } = loadServerConfig(process.env)
const dev = process.argv.includes('--dev')
if (mode === 'demo' && process.env.NODE_ENV === 'production') {
  throw new Error('Demo provisioning disabled in production.')
}
const testDirectory = process.env.EFT_CHAT_TEST === '1' ? 'private/browser-tests/chat/' : 'private/browser-tests/'
const directory = process.env.NODE_ENV === 'test' ? testDirectory : 'private/'
const demoDirectory = mode === 'demo' ? fileURLToPath(new URL('../../../' + directory, import.meta.url)) : undefined
let routes: ReturnType<typeof createApi> | undefined
const webRoot = dev
  ? undefined
  : fileURLToPath(new URL('../../web/dist/', import.meta.url))

let database: Awaited<ReturnType<typeof connectDatabase>> | undefined
let stopping = false
let retry: NodeJS.Timeout | undefined
let startup: Promise<void> | undefined

async function connect() {
  try {
    database = await connectDatabase(uri, demoDirectory, mode === 'demo')
    routes = createApi(database.models, port, dev)
    console.log('MongoDB connected (' + mode + ')')
  } catch {
    if (!stopping) {
      console.error('Database unavailable. Check configuration, download access or private demo sheet. Retrying in 10s.')
      retry = setTimeout(() => { startup = connect() }, 10_000)
    }
  }
}

const app = createApp(async () => database ? database.ready() : false, webRoot, () => routes?.api, mode === 'demo')
const server = app.listen(port, '127.0.0.1', () => {
  console.log('EasyFitTrack listening on http://127.0.0.1:' + port)
  startup = connect()
})

async function shutdown() {
  if (stopping) return
  stopping = true
  clearTimeout(retry)
  server.close()
  await startup
  routes?.closeChat()
  await database?.close()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

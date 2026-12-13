import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import express, { type Router } from 'express'
import { fail, handleError } from './middleware/security.js'

export function createApp(ready: () => Promise<boolean>, webRoot?: string, routes?: () => Router | undefined, demoAccounts = false) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/health', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.get('/health/live', (_req, res) => {
    res.json({ status: 'live' })
  })
  app.get('/health/ready', async (_req, res) => {
    res.set('X-Demo-Accounts', String(demoAccounts))
    const available = await ready().catch(() => false)
    res.status(available ? 200 : 503).json({ status: available ? 'ready' : 'unavailable' })
  })

  app.use('/api/v1', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!routes) return next()
    const router = routes()
    if (!router) return fail(res, 503, 'STARTING', 'Database unavailable. Please try again shortly.')
    router(req, res, next)
  })
  app.use('/api', handleError)
  app.use(['/api', '/health'], (_req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Unknown endpoint', requestId: randomUUID() },
    })
  })

  if (webRoot) {
    app.use(express.static(webRoot, { dotfiles: 'deny' }))
    app.get('/{*path}', (req, res, next) => {
      if (!req.accepts('html')) return next()
      res.sendFile(join(webRoot, 'index.html'))
    })
  }
  return app
}

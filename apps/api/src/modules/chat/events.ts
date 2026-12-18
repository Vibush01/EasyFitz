import type { Request, Response } from 'express'
import type { SessionData } from 'express-session'
import { absolute, fail } from '../../middleware/security.js'
import type { Models } from '../identity/models.js'
import { roster, type Access, type Context } from './access.js'

function sessionFor(req: Request) {
  return new Promise<SessionData | null | undefined>((resolve, reject) => {
    req.sessionStore.get(req.sessionID, (error, session) => error ? reject(error) : resolve(session))
  })
}

function signature(rows: Access[]) {
  return rows.map(item => [
    item.contact.version, item.writable, item.thread?._id, item.thread?.last,
    item.thread?.trainerRead, item.thread?.partnerRead,
  ].join('/')).sort().join('|')
}

type Stream = { ctx: Context, check: () => void, close: () => void }

// Single API process for the local demo. A notification is just a prompt to
// re-read authorized data. A reconnect always performs the same reconciliation.
export function createChatEvents(models: Models, clock: () => Date) {
  const streams = new Set<Stream>()
  function subscribe(req: Request, res: Response, ctx: Context, initial: Access[]) {
    if ([...streams].filter(entry => entry.ctx.user === ctx.user).length >= 5) {
      return fail(res, 429, 'STREAM_LIMIT', 'Close another chat tab and try again.')
    }
    if (res.destroyed) return
    let fingerprint = signature(initial)
    let running = false
    let pending = false
    let timer: NodeJS.Timeout
    const stream = { ctx, check, close }
    function close() {
      streams.delete(stream)
      clearTimeout(timer)
      if (!res.writableEnded) res.end()
    }
    async function check() {
      if (running) { pending = true; return }
      running = true
      clearTimeout(timer)
      try {
        const session = await sessionFor(req)
        const identity = session?.identity
        if (!identity || identity.id !== ctx.user || session?.csrf !== req.get('X-CSRF-Token') ||
          Date.now() - identity.started >= absolute || !await models.User.exists({
            _id: ctx.user, disabled: false, reviewer: false, authVersion: identity.version,
          })) {
          if (!streams.has(stream)) return
          res.write('data: session\n\n')
          return close()
        }
        const rows = await roster(models, ctx, clock())
        if (!streams.has(stream)) return
        if (!rows) {
          res.write('data: unavailable\n\n')
          return close()
        }
        const next = signature(rows)
        if (!res.write(next === fingerprint ? ': heartbeat\n\n' : 'data: refresh\n\n')) return close()
        fingerprint = next
        const delay = Math.min(10000, ...rows.map(row => row.boundary ? Date.parse(row.boundary) - clock().getTime() : 10000))
        timer = setTimeout(check, Math.max(10, delay))
      } catch {
        close()
      } finally {
        running = false
        if (pending && streams.has(stream)) {
          pending = false
          void check()
        }
      }
    }
    streams.add(stream)
    res.on('close', close)
    res.set({ 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no', 'Cache-Control': 'no-store, no-transform' })
    res.write('data: ready\n\n')
    void check()
  }
  return {
    subscribe,
    changed(gym?: string, participants?: string[]) {
      for (const stream of streams) {
        if (gym && stream.ctx.gym !== gym) continue
        if (!participants || participants.includes(stream.ctx.user)) stream.check()
      }
    },
    close() { for (const stream of streams) stream.close() },
  }
}

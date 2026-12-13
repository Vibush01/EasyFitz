import { randomBytes, randomUUID } from 'node:crypto'
import type { ErrorRequestHandler, Request, RequestHandler, Response } from 'express'
import session from 'express-session'
import MongoStore from 'connect-mongo'
import type { Connection } from 'mongoose'
import type { Models } from '../modules/identity/models.js'

declare module 'express-session' {
  interface SessionData {
    csrf?: string
    identity?: { id: string, version: number, started: number, reviewer: boolean }
  }
}

export const idle = 30 * 60_000
export const absolute = 12 * 60 * 60_000
export const token = () => randomBytes(32).toString('base64url')

export function fail(res: Response, status: number, code: string, message: string) {
  res.status(status).json({ error: { code, message, requestId: randomUUID() } })
}

export const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)
  if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    return fail(res, 400, 'INVALID_BODY', 'Send a valid JSON object under 8 KB.')
  }
  fail(res, 500, 'SERVER_ERROR', 'Something went wrong. Try again.')
}

export function protect(connection: Connection, models: Models, port: number, dev: boolean) {
  // Only the combined dev launcher may select a different browser port.
  const webPort = dev ? Number(process.env.EFT_DEV_WEB_PORT ?? 5173) : port
  const origin = 'http://127.0.0.1:' + webPort
  const name = 'eft.sid.' + port
  const cookie = { httpOnly: true, sameSite: 'lax' as const, secure: false, path: '/' }
  const sessions = session({
    name, secret: token(), resave: false, saveUninitialized: false, rolling: true,
    store: MongoStore.create({
      client: connection.getClient(), dbName: connection.name, autoRemove: 'disabled',
    }),
    cookie: { ...cookie, maxAge: idle },
  })

  async function destroy(req: Request, res: Response) {
    await new Promise<void>((resolve, reject) =>
      req.session.destroy(err => err ? reject(err) : resolve()))
    res.clearCookie(name, cookie)
  }

  const checkWrite: RequestHandler = (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
        (req.get('origin') !== origin || !req.session.csrf ||
        req.get('X-CSRF-Token') !== req.session.csrf)) {
      return fail(res, 403, 'CSRF', 'Session changed. Refresh and try again.')
    }
    next()
  }

  const signedIn: RequestHandler = async (req, res, next) => {
    const identity = req.session.identity
    if (identity && Date.now() - identity.started < absolute) {
      const actor = await models.User.findOne({
        _id: identity.id, disabled: false, authVersion: identity.version, reviewer: identity.reviewer,
      }).lean()
      if (actor) {
        // A background tab may still hold the previous session's token after
        // another tab signs in. Never return the new account's data to it.
        const supplied = req.get('X-CSRF-Token')
        if (supplied !== undefined && supplied !== req.session.csrf) {
          return fail(res, 403, 'SESSION_CHANGED', 'Session changed. Reload the page.')
        }
        res.locals.actor = actor
        return next()
      }
    }
    if (identity) await destroy(req, res)
    fail(res, 401, 'SIGN_IN_REQUIRED', 'Sign in to continue.')
  }

  return { sessions, checkWrite, signedIn, destroy }
}

// Single-process local demo. Expire buckets even if a submitting address never returns.
export function limitAttempts(max: number, key: (req: Request) => string): RequestHandler {
  const buckets = new Map<string, { count: number, end: number }>()
  return (req, res, next) => {
    const now = Date.now()
    for (const [id, bucket] of buckets) if (bucket.end <= now) buckets.delete(id)
    const id = key(req)
    const bucket = buckets.get(id) ?? { count: 0, end: now + 60_000 }
    buckets.set(id, bucket)
    if (++bucket.count > max) {
      res.set('Retry-After', String(Math.ceil((bucket.end - now) / 1000)))
      return fail(res, 429, 'RATE_LIMIT', 'Too many attempts. Try again in a minute.')
    }
    next()
  }
}

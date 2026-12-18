import { chatRoutes } from '../chat/routes.js'
import { contactRoutes } from '../contact/routes.js'
import { recruitmentRoutes } from '../recruitment/routes.js'
import { nutritionRoutes } from '../nutrition/routes.js'
import { workoutRoutes } from '../workouts/routes.js'
import { membershipRoutes } from '../memberships/routes.js'
import { gymRoutes } from '../gyms/routes.js'
import express from 'express'
import { z } from 'zod'
import { fail, limitAttempts, protect, token } from '../../middleware/security.js'
import { profileRoutes } from '../profiles/routes.js'
import { currentUser } from './access.js'
import { hashPassword, verifyPassword } from './password.js'
import type { Models } from './models.js'

const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(1).max(128),
})
const registration = credentials.extend({
  name: z.string().trim().min(2).max(60).regex(/^[^\p{Cc}]+$/u),
  email: credentials.shape.email.refine(email => email.endsWith('.test')),
  password: z.string().min(12).max(128),
})
const reserved = /^(admin[12]|owner[1-3]|trainer[1-4]|member[1-6])@easyfit\.test$/

export function createApi(models: Models, port: number, dev = false, now = () => new Date()) {
  const api = express.Router()
  const { sessions, checkWrite, signedIn, destroy } = protect(models.User.db, models, port, dev)
  api.use(sessions, checkWrite, express.json({ limit: '8kb' }))
  api.use('/auth', (req, res, next) => {
    if (Object.keys(req.query).length) return fail(res, 422, 'INVALID_QUERY', 'Unexpected query fields.')
    next()
  })
  api.get('/auth/csrf', (req, res) => {
    req.session.csrf ??= token()
    res.json({ csrfToken: req.session.csrf })
  })

  const byIp = limitAttempts(60, req => req.ip ?? 'local')
  const byEmail = limitAttempts(8, req =>
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '')
  api.post('/auth/register', byIp, byEmail, async (req, res) => {
    const input = registration.safeParse(req.body)
    if (!input.success) {
      return fail(res, 422, 'INVALID_ACCOUNT', 'Use a fictional name, a .test email and a 12–128 character password.')
    }
    const { name, email, password } = input.data
    if (!reserved.test(email)) {
      try {
        const user = await models.User.create({ name, email, passwordHash: await hashPassword(password) })
        res.status(201).json({ id: user._id.toString() })
        return
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error
      }
    }
    fail(res, 409, 'EMAIL_TAKEN', 'This email is already in use. Sign in or choose another.')
  })

  api.post('/auth/login', byIp, byEmail, async (req, res) => {
    const input = credentials.safeParse(req.body)
    if (!input.success) return fail(res, 422, 'INVALID_LOGIN', 'Enter your email and password.')
    const { email, password } = input.data
    const user = await models.User.findOne({ email }).select('+passwordHash').lean()
    const matches = await verifyPassword(password, user?.passwordHash)
    if (!user || !matches || user.disabled) {
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
    }
    const profile = await currentUser(models, user)
    await new Promise<void>((resolve, reject) =>
      req.session.regenerate(err => err ? reject(err) : resolve()))
    req.session.identity = {
      id: profile.id, version: user.authVersion, started: Date.now(), reviewer: user.reviewer,
    }
    req.session.csrf = token()
    res.json({ ...profile, csrfToken: req.session.csrf })
  })

  api.get(['/auth/me', '/auth/workspaces/:view'], signedIn, async (req, res) => {
    const profile = await currentUser(models, res.locals.actor)
    if (req.params.view && !profile.views.includes(String(req.params.view))) {
      return fail(res, 403, 'FORBIDDEN', 'This workspace is unavailable for your account.')
    }
    if (req.session.csrf) res.set('X-CSRF-Token', req.session.csrf)
    res.json(profile)
  })

  const chat = chatRoutes(models, signedIn, now)
  api.post('/auth/logout', signedIn, async (req, res) => {
    if (!z.strictObject({}).safeParse(req.body ?? {}).success) {
      return fail(res, 422, 'INVALID_BODY', 'Unexpected fields.')
    }
    await destroy(req, res)
    chat.events.changed(undefined, [String(res.locals.actor._id)])
    res.sendStatus(204)
  })
  api.use('/chat', chat.routes)
  api.use((req, res, next) => {
    if (req.method === 'POST' && /\/(staff|decision|payment)$/.test(req.path)) {
      res.once('finish', () => {
        if (res.statusCode < 300) chat.events.changed()
      })
    }
    next()
  })
  api.use(contactRoutes(models, signedIn, now))
  api.use(recruitmentRoutes(models, signedIn, now))
  api.use(nutritionRoutes(models, signedIn, now))
  api.use(workoutRoutes(models, signedIn, now))
  api.use(membershipRoutes(models, signedIn, now))
  api.use('/me', signedIn, profileRoutes(models))
  api.use(gymRoutes(models, signedIn))
  return { api, signedIn, closeChat: chat.events.close }
}

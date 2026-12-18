import { Router, type RequestHandler, type Response } from 'express'
import { z } from 'zod'
import { chatContext, chatId, chatView, readInput, sendInput, startInput } from '@easyfittrack/profiles/chat'
import { fail, limitAttempts } from '../../middleware/security.js'
import type { Models } from '../identity/models.js'
import { history, personal } from '../personal.js'
import { gymsFor, roster, type Access, type Context } from './access.js'
import { createChatEvents } from './events.js'
import { ChatConflict, display, send, summary } from './messages.js'

const invalid = (res: Response) => fail(res, 422, 'INVALID_CHAT', 'Check the chat details and message length.')
const unavailable = (res: Response) => fail(res, 404, 'NOT_FOUND', 'This conversation is unavailable. Refresh chat.')
const page = chatContext.extend(history.shape)
const position = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().nonnegative())
const messages = chatContext.extend({
  version: readInput.shape.version, limit: history.shape.limit, before: position.optional(), after: position.optional(),
}).refine(row => row.before === undefined || row.after === undefined)
const scope = (res: Response): Context => res.locals.chat

export function chatRoutes(models: Models, signedIn: RequestHandler, clock: () => Date) {
  const routes = Router()
  const events = createChatEvents(models, clock)
  routes.use(signedIn, personal, (req, res, next) => {
    // Authentication and write-CSRF checks already ran. Passive requests
    // must not roll the cookie or touch the stored idle deadline.
    if (req.method === 'GET' || req.path.endsWith('/read')) Reflect.deleteProperty(req, 'session')
    next()
  })
  routes.get('/gyms', async (req, res) => {
    const query = z.strictObject({ view: chatView }).safeParse(req.query)
    if (!query.success) return invalid(res)
    res.json(await gymsFor(models, String(res.locals.actor._id), query.data.view, clock()))
  })

  routes.use((req, res, next) => {
    const input = chatContext.safeParse({ gym: req.query.gym, view: req.query.view })
    if (!input.success || (req.method === 'POST' && !chatContext.safeParse(req.query).success)) return invalid(res)
    res.locals.chat = { ...input.data, user: String(res.locals.actor._id) }
    next()
  })
  routes.get('/events', async (req, res) => {
    if (!chatContext.safeParse(req.query).success || !req.get('X-CSRF-Token')) return invalid(res)
    const ctx = scope(res)
    const rows = await roster(models, ctx, clock())
    if (!rows) return unavailable(res)
    events.subscribe(req, res, ctx, rows)
  })

  routes.get(['/contacts', '/threads'], async (req, res) => {
    const query = page.safeParse(req.query)
    if (!query.success) return invalid(res)
    const { limit, cursor } = query.data
    const ctx = scope(res)
    const rows = await roster(models, ctx, clock())
    if (!rows) return unavailable(res)
    const contacts = req.path === '/contacts'
    const sorted = rows.filter(entry => contacts ? entry.writable : entry.thread)
    const key = (entry: Access) => contacts ? entry.contact.id : String(entry.thread!._id)
    const activity = (entry: Access) => entry.thread?.history === entry.history ? entry.thread.updated?.getTime() ?? 0 : 0
    sorted.sort((a, b) => (contacts ? a.contact.name.localeCompare(b.contact.name) : activity(b) - activity(a)) ||
      key(a).localeCompare(key(b)))
    const start = cursor ? sorted.findIndex(entry => key(entry) === cursor) + 1 : 0
    if (cursor && !start) return invalid(res)
    const slice = sorted.slice(start, start + limit)
    const items = contacts ? slice.map(entry => entry.contact) :
      await Promise.all(slice.map(entry => summary(models, ctx, entry)))
    res.json({ items, nextCursor: start + limit < sorted.length ? key(slice.at(-1)!) : null })
  })

  const throttle = limitAttempts(60, req => req.session.identity!.id)
  function post(first: boolean): RequestHandler {
    return async (req, res) => {
      const ctx = scope(res)
      const input = (first ? startInput : sendInput).safeParse(req.body)
      if (!input.success || (!first && !chatId.safeParse(req.params.id).success)) return invalid(res)
      const select = (row: Access) => first ?
        row.contact.id === req.body.recipient && row.contact.role === req.body.role :
        String(row.thread?._id) === req.params.id
      try {
        const saved = await send(models, ctx, clock, input.data, select)
        if (!saved) return unavailable(res)
        if (saved.created) events.changed(ctx.gym, [saved.key.trainer, saved.key.partner])
        res.status(saved.created ? 201 : 200).json({ thread: saved.thread, message: saved.message })
      } catch (error) {
        if (!(error instanceof ChatConflict)) throw error
        fail(res, 409, 'REUSED_KEY', 'This request was already used for another message.')
      }
    }
  }
  routes.post('/threads', throttle, post(true))
  routes.post('/threads/:id/messages', throttle, post(false))

  routes.get('/threads/:id/messages', async (req, res) => {
    const input = messages.safeParse(req.query)
    if (!input.success || !chatId.safeParse(req.params.id).success) return invalid(res)
    const { before, after, limit, version } = input.data
    const ctx = scope(res)
    const row = (await roster(models, ctx, clock()))?.find(entry => String(entry.thread?._id) === req.params.id)
    if (!row?.thread || row.contact.version !== version) return unavailable(res)
    const rows = await models.Message.find({
      thread: row.thread._id, history: row.history,
      ...(before !== undefined && { sequence: { $lt: before } }),
      ...(after !== undefined && { sequence: { $gt: after } }),
    }).sort({ sequence: after !== undefined ? 1 : -1 }).limit(limit + 1).lean()
    const items = rows.slice(0, limit).map(item => display(item, ctx.user))
    res.json({ items: after !== undefined ? items : items.reverse(), more: rows.length > limit })
  })

  routes.post('/threads/:id/read', async (req, res) => {
    const input = readInput.safeParse(req.body)
    if (!input.success || !chatId.safeParse(req.params.id).success) return invalid(res)
    const ctx = scope(res)
    const row = (await roster(models, ctx, clock()))?.find(entry => String(entry.thread?._id) === req.params.id)
    if (!row?.thread || row.contact.version !== input.data.version) return unavailable(res)
    const { sequence } = input.data
    if (!await models.Message.exists({ thread: row.thread._id, history: row.history, sequence })) return invalid(res)
    const field = ctx.view === 'trainer' ? 'trainerRead' : 'partnerRead'
    const result = await models.Thread.updateOne({ _id: row.thread._id, history: row.history }, { $max: { [field]: sequence } })
    if (!result.matchedCount) return unavailable(res)
    if (result.modifiedCount) events.changed(ctx.gym, [ctx.user])
    res.json({ ok: true })
  })
  return { routes, events }
}

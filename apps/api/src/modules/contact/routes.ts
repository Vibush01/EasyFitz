import { Router, type RequestHandler, type Response } from 'express'
import { z } from 'zod'
import { contactInput, topics, type InboxPage } from '@easyfittrack/profiles/contact'
import { fail, limitAttempts } from '../../middleware/security.js'
import type { Models } from '../identity/models.js'

const id = z.string().regex(/^[a-f0-9]{24}$/i)
const queue = z.strictObject({
  status: z.enum(['open', 'resolved']).default('open'),
  category: z.enum(topics).optional(),
  cursor: id.optional(),
})
const invalid = (res: Response) => fail(res, 422, 'INVALID_INPUT', 'Check your message and use a fictional .test email.')

export function contactRoutes({ Contact }: Models, signedIn: RequestHandler, now: () => Date) {
  const routes = Router()
  routes.post('/contact', limitAttempts(10, req => req.ip ?? 'local'), async (req, res) => {
    const input = contactInput.safeParse(req.body)
    if (!input.success || Object.keys(req.query).length) return invalid(res)
    try {
      await Contact.create({ ...input.data, createdAt: now() })
    } catch (error) {
      // A retry after a lost response must not create another inbox entry.
      if ((error as { code?: number }).code !== 11000) throw error
      if (!await Contact.exists(input.data)) {
        return fail(res, 409, 'CONFLICT', 'Message changed. Refresh before sending a new message.')
      }
    }
    res.sendStatus(204)
  })

  routes.use('/admin/contacts', signedIn, (_req, res, next) => {
    if (!res.locals.actor.reviewer) return fail(res, 403, 'FORBIDDEN', 'Reviewer access required.')
    next()
  })
  routes.get('/admin/contacts', async (req, res) => {
    const input = queue.safeParse(req.query)
    if (!input.success) return fail(res, 422, 'INVALID_QUERY', 'Check the inbox filters.')
    const { status, category, cursor } = input.data
    const limit = 20
    const rows = await Contact.find({
      resolvedAt: status === 'open' ? null : { $ne: null },
      ...(category && { category }),
      ...(cursor && { _id: { $lt: cursor } }),
    }).sort({ _id: -1 }).limit(limit + 1).lean()
    const items = rows.slice(0, limit).map(row => ({
      id: row._id.toString(), name: row.name, email: row.email, subject: row.subject,
      category: row.category, source: row.source,
      message: row.message, createdAt: row.createdAt.toISOString(), resolvedAt: row.resolvedAt?.toISOString() ?? null,
    }))
    res.json({ items, nextCursor: rows.length > limit ? items.at(-1)!.id : null } satisfies InboxPage)
  })

  routes.post('/admin/contacts/:id/resolve', async (req, res) => {
    if (!id.safeParse(req.params.id).success || Object.keys(req.query).length ||
        !z.strictObject({}).safeParse(req.body ?? {}).success) {
      return fail(res, 422, 'INVALID_INPUT', 'Invalid resolution request.')
    }
    const result = await Contact.updateOne({ _id: req.params.id, resolvedAt: null },
      { $set: { resolvedAt: now(), resolvedBy: res.locals.actor._id } })
    if (!result.matchedCount) return fail(res, 409, 'CONFLICT', 'Message is no longer open. Refresh the inbox.')
    res.sendStatus(204)
  })
  return routes
}

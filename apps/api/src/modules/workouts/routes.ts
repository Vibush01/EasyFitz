import { Router, type RequestHandler, type Response } from 'express'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { exercises, workoutInput } from '@easyfittrack/profiles/workouts'
import { fail } from '../../middleware/security.js'
import type { Models } from '../identity/models.js'

const limit = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(50)).default(20)
const history = z.strictObject({ limit, cursor: z.string().regex(/^[a-f0-9]{24}$/i).optional() })
const library = z.strictObject({
  limit, cursor: z.string().max(64).optional(), q: z.string().trim().min(1).max(64).optional(),
})
const invalid = (res: Response) => fail(res, 422, 'INVALID_QUERY', 'Check the search and page options.')
const fields = 'performedAt exercises'
function output(row: { _id: unknown, performedAt: Date, exercises: unknown[] }) {
  return { id: String(row._id), performedAt: row.performedAt, exercises: row.exercises }
}

export function workoutRoutes({ Workout }: Models, signedIn: RequestHandler, clock: () => Date) {
  const routes = Router()
  const personal: RequestHandler = (req, res, next) => {
    if (res.locals.actor.reviewer) return fail(res, 403, 'PERSONAL_ONLY', 'Use a personal account.')
    if (req.get('X-CSRF-Token') && req.get('X-CSRF-Token') !== req.session.csrf) {
      return fail(res, 403, 'SESSION_CHANGED', 'Session changed. Reload the page.')
    }
    next()
  }
  routes.get('/exercises', signedIn, personal, (req, res) => {
    const query = library.safeParse(req.query)
    if (!query.success) return invalid(res)
    const { cursor, limit, q } = query.data
    const matches = exercises.filter(item => item.name.toLowerCase().includes(q?.toLowerCase() ?? ''))
    const start = cursor === undefined ? 0 : matches.findIndex(item => item.id === cursor) + 1
    if (cursor !== undefined && !start) return invalid(res)
    const items = matches.slice(start, start + limit)
    res.json({ items, nextCursor: start + limit < matches.length ? items.at(-1)?.id : null })
  })

  routes.post('/me/workouts', signedIn, personal, async (req, res) => {
    if (Object.keys(req.query).length) return invalid(res)
    const parsed = workoutInput.safeParse(req.body)
    const key = z.uuid().optional().safeParse(req.get('Idempotency-Key'))
    if (!parsed.success || !key.success || parsed.data.performedAt > clock()) {
      return fail(res, 422, 'INVALID_WORKOUT', 'Check the date, exercises and set values.')
    }
    const userId = res.locals.actor._id
    const { performedAt } = parsed.data
    const entries = parsed.data.exercises.map(item => ({
      ...exercises.find(e => e.id === item.exerciseId)!, sets: item.sets,
    }))
    try {
      const saved = await Workout.create({ userId, performedAt, exercises: entries, requestKey: key.data })
      res.status(201).json(output(saved.toObject()))
    } catch (error) {
      if (!key.data || (error as { code?: number }).code !== 11000) throw error
      const existing = await Workout.findOne({ userId, requestKey: key.data }).select(fields).lean()
      if (!existing || existing.performedAt.getTime() !== performedAt.getTime() ||
        !isDeepStrictEqual(existing.exercises, entries)) {
        return fail(res, 409, 'REUSED_KEY', 'A different workout was saved. Check your history.')
      }
      res.json(output(existing))
    }
  })

  routes.get('/me/workouts', signedIn, personal, async (req, res) => {
    const query = history.safeParse(req.query)
    if (!query.success) return invalid(res)
    const { cursor, limit } = query.data
    const userId = res.locals.actor._id
    const anchor = cursor ? await Workout.findOne({ userId, _id: cursor }).select('performedAt').lean() : null
    if (cursor && !anchor) return invalid(res)
    const rows = await Workout.find({
      userId, ...(anchor && { $or: [
        { performedAt: { $lt: anchor.performedAt } },
        { performedAt: anchor.performedAt, _id: { $lt: anchor._id } },
      ] }),
    }).select(fields).sort({ performedAt: -1, _id: -1 }).limit(limit + 1).lean()
    const items = rows.slice(0, limit).map(output)
    res.json({ items, nextCursor: rows.length > limit ? items.at(-1)?.id : null })
  })
  return routes
}

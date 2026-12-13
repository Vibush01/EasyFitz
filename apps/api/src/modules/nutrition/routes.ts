import { Router, type RequestHandler, type Response } from 'express'
import { z } from 'zod'
import { mealInput, portion, targetsInput, total, weightInput } from '@easyfittrack/profiles/nutrition'
import { fail } from '../../middleware/security.js'
import type { Models } from '../identity/models.js'
import { history, invalid, library, personal } from '../personal.js'
import { foods } from './foods.js'

const dateQuery = z.strictObject({ date: z.iso.date() })
const keyInput = z.uuid().optional()
const targetFields = 'calories protein carbs fat -_id'
const mealFields = 'eatenAt foodId quantity unit category food values'
const weightFields = 'measuredAt kg'

function output<T extends { _id: unknown }>(row: T) {
  const { _id, ...fields } = row
  return { id: String(_id), ...fields }
}

// Only replay a retry when both the caller and every submitted field match.
async function append(res: Response, key: string | undefined, create: () => Promise<unknown>,
  findMatch: () => Promise<{ _id: unknown } | null>) {
  try {
    const created = await create()
    res.status(201).json(created)
  } catch (error) {
    if (!key || (error as { code?: number }).code !== 11000) throw error
    const existing = await findMatch()
    if (!existing) return fail(res, 409, 'REUSED_KEY', 'Another entry was saved. Check your history.')
    res.json(output(existing))
  }
}

export function nutritionRoutes({ Meal, Weight, Target }: Models, signedIn: RequestHandler, clock: () => Date) {
  const routes = Router()
  routes.get('/foods', signedIn, personal, (req, res) => {
    const query = library.safeParse(req.query)
    if (!query.success) return invalid(res)
    const { cursor, limit, q } = query.data
    const matches = foods.filter(food => food.name.toLowerCase().includes(q?.toLowerCase() ?? ''))
    const start = cursor === undefined ? 0 : matches.findIndex(food => food.id === cursor) + 1
    if (cursor !== undefined && !start) return invalid(res)
    const items = matches.slice(start, start + limit)
    res.json({ items, nextCursor: start + limit < matches.length ? items.at(-1)?.id : null })
  })

  routes.put('/me/nutrition/targets', signedIn, personal, async (req, res) => {
    if (Object.keys(req.query).length) return invalid(res)
    const parsed = targetsInput.safeParse(req.body)
    if (!parsed.success) return fail(res, 422, 'INVALID_TARGETS', 'Enter four nonnegative daily targets.')
    const userId = res.locals.actor._id
    await Target.updateOne({ userId }, { $set: parsed.data }, { upsert: true })
    res.json(parsed.data)
  })

  routes.post('/me/meals', signedIn, personal, async (req, res) => {
    if (Object.keys(req.query).length) return invalid(res)
    const parsed = mealInput.safeParse(req.body)
    const key = keyInput.safeParse(req.get('Idempotency-Key'))
    if (!parsed.success || !key.success || parsed.data.eatenAt > clock()) {
      return fail(res, 422, 'INVALID_MEAL', 'Check the date, meal and quantity.')
    }
    const { foodId, quantity, unit } = parsed.data
    const food = foods.find(item => item.id === foodId)
    const values = food && portion(food, quantity, unit)
    if (!values) return fail(res, 422, 'INVALID_PORTION', 'Choose a listed food and supported unit.')
    const record = { userId: res.locals.actor._id, requestKey: key.data, ...parsed.data }
    await append(res, key.data, async () => {
      const saved = await Meal.create({ ...record, food, values })
      return { id: String(saved._id), ...parsed.data, food, values }
    }, () => Meal.findOne(record).select(mealFields).lean().exec())
  })

  routes.get('/me/nutrition', signedIn, personal, async (req, res) => {
    const query = dateQuery.safeParse(req.query)
    if (!query.success) return invalid(res)
    const userId = res.locals.actor._id
    const start = new Date(query.data.date + 'T00:00:00+05:30')
    const end = new Date(start.getTime() + 86_400_000)
    const [rows, targets] = await Promise.all([
      Meal.find({ userId, eatenAt: { $gte: start, $lt: end } }).select(mealFields).sort({ eatenAt: -1, _id: -1 }).lean(),
      Target.findOne({ userId }).select(targetFields).lean(),
    ])
    res.json({ entries: rows.map(output), totals: total(rows), targets })
  })

  routes.post('/me/weights', signedIn, personal, async (req, res) => {
    if (Object.keys(req.query).length) return invalid(res)
    const parsed = weightInput.safeParse(req.body)
    const key = keyInput.safeParse(req.get('Idempotency-Key'))
    if (!parsed.success || !key.success || parsed.data.measuredAt > clock()) {
      return fail(res, 422, 'INVALID_WEIGHT', 'Enter a positive weight and a measurement time up to now.')
    }
    const record = { userId: res.locals.actor._id, requestKey: key.data, ...parsed.data }
    await append(res, key.data, async () => {
      const saved = await Weight.create(record)
      return { id: String(saved._id), ...parsed.data }
    }, () => Weight.findOne(record).select(weightFields).lean().exec())
  })

  routes.get('/me/weights', signedIn, personal, async (req, res) => {
    const query = history.safeParse(req.query)
    if (!query.success) return invalid(res)
    const { cursor, limit } = query.data
    const userId = res.locals.actor._id
    const anchor = cursor ? await Weight.findOne({ userId, _id: cursor }).select('measuredAt').lean() : null
    if (cursor && !anchor) return invalid(res)
    const rows = await Weight.find({
      userId, ...(anchor && { $or: [
        { measuredAt: { $lt: anchor.measuredAt } },
        { measuredAt: anchor.measuredAt, _id: { $lt: anchor._id } },
      ] }),
    }).select(weightFields).sort({ measuredAt: -1, _id: -1 }).limit(limit + 1).lean()
    const items = rows.slice(0, limit).map(output)
    res.json({ items, nextCursor: rows.length > limit ? items.at(-1)?.id : null })
  })
  return routes
}

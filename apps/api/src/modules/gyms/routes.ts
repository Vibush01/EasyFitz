import { Router, type ErrorRequestHandler, type RequestHandler, type Response } from 'express'
import { Types } from 'mongoose'
import { z } from 'zod'
import { changes, decision, details, planInput, submission, type Listing } from '@easyfittrack/profiles/gyms'
import { fail } from '../../middleware/security.js'
import { canReview, requireOwner } from '../identity/access.js'
import type { Models } from '../identity/models.js'

const objectId = z.string().regex(/^[a-f0-9]{24}$/i)
const page = z.strictObject({
  cursor: objectId.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})
const searchText = z.string().trim().min(1).max(80).refine(value => !value.includes('\0'))
  .transform(value => {
    const words = value.split(/\s+/).map(word => word.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'))
    return new RegExp(words.join('\\s+'), 'i')
  })
const discovery = page.extend({
  name: searchText.optional(),
  area: searchText.optional(),
  maxPricePaise: z.string().regex(/^\d{1,9}$/).transform(Number).pipe(planInput.shape.pricePaise).optional(),
})
const queue = page.extend({ status: z.enum(['pending', 'approved', 'rejected']).optional() })
const invalid = (res: Response) => fail(res, 422, 'INVALID_INPUT', 'Check the submitted fields and try again.')
const missing = (res: Response) => fail(res, 404, 'NOT_FOUND', 'Record unavailable.')
const forbidden = (res: Response) => fail(res, 403, 'FORBIDDEN', 'Your account cannot perform this action.')
class Conflict extends Error {}

function listing(data: Listing): Listing {
  const { name, area, description, revision } = data
  const plans = data.plans.map(({ id, title, revision, durationUnit, durationValue, pricePaise }) =>
    ({ id, title, revision, durationUnit, durationValue, pricePaise }))
  return { name, area, description, revision, plans }
}

function paginate<T extends { id: string }>(rows: T[], limit: number) {
  const items = rows.slice(0, limit)
  return { items, nextCursor: rows.length > limit ? items.at(-1)?.id : null }
}

export function gymRoutes(models: Models, signedIn: RequestHandler) {
  const { Gym, Review, Grant } = models
  const routes = Router()
  const personal: RequestHandler = (_req, res, next) =>
    res.locals.actor.reviewer ? forbidden(res) : next()
  const reviewer: RequestHandler = (_req, res, next) =>
    res.locals.actor.reviewer ? next() : forbidden(res)
  const noQuery: RequestHandler = (req, res, next) =>
    Object.keys(req.query).length ? invalid(res) : next()

  routes.get('/gyms', async (req, res) => {
    const input = discovery.safeParse(req.query)
    if (!input.success) return invalid(res)
    const { cursor, limit, name, area, maxPricePaise } = input.data
    const rows = await Gym.find({
      published: { $exists: true },
      ...(name && { 'published.name': name }),
      ...(area && { 'published.area': area }),
      ...(maxPricePaise !== undefined && { 'published.plans.pricePaise': { $lte: maxPricePaise } }),
      ...(cursor && { _id: { $gt: cursor } }),
    })
      .select('published').sort({ _id: 1 }).limit(limit + 1).lean()
    res.json(paginate(rows.map(row => {
      const { name, area, plans } = row.published!
      return { id: String(row._id), name, area, startingPricePaise: Math.min(...plans.map(p => p.pricePaise)) }
    }), limit))
  })

  routes.get('/gyms/:gym', noQuery, async (req, res) => {
    if (!objectId.safeParse(req.params.gym).success) return invalid(res)
    const row = await Gym.findById(req.params.gym).select('published').lean()
    if (!row?.published) return missing(res)
    res.json({ id: String(row._id), ...listing(row.published) })
  })

  routes.post('/gyms', signedIn, personal, noQuery, async (req, res) => {
    const input = details.safeParse(req.body)
    const key = z.uuid().optional().safeParse(req.get('Idempotency-Key'))
    if (!input.success || !key.success) return invalid(res)
    const creationKey = key.data && res.locals.actor._id + '/' + key.data
    const draft = { ...input.data, revision: 1, plans: [] }
    const gymId = new Types.ObjectId()
    try {
      await Gym.db.transaction(async session => {
        await new Gym({ _id: gymId, creationKey, status: 'draft', draft }).save({ session })
        await new Grant({ gymId, userId: res.locals.actor._id, active: true }).save({ session })
      })
    } catch (error) {
      if (!creationKey || (error as { code?: number }).code !== 11000) throw error
      const existing = await Gym.findOne({ creationKey }).lean()
      if (!existing || !await Grant.exists({ userId: res.locals.actor._id, gymId: existing._id, active: true })) {
        return missing(res)
      }
      const { name, area, description } = existing.draft
      if (name !== draft.name || area !== draft.area || description !== draft.description) {
        return fail(res, 409, 'REUSED_KEY', 'This gym was already created. Refresh your workspaces.')
      }
      res.json({ id: String(existing._id), ...listing(existing.draft), status: existing.status })
      return
    }
    res.status(201).json({ id: String(gymId), ...draft, status: 'draft' })
  })

  routes.get('/owner/gyms', signedIn, personal, async (req, res) => {
    const input = page.safeParse(req.query)
    if (!input.success) return invalid(res)
    const { cursor, limit } = input.data
    const ids = await Grant.distinct('gymId', { userId: res.locals.actor._id, active: true })
    const gyms = await Gym.find({ _id: { $in: ids, ...(cursor && { $gt: cursor }) } })
      .sort({ _id: 1 }).limit(limit + 1).lean()
    res.json(paginate(gyms.map(g => ({
      id: String(g._id), name: g.draft.name, area: g.draft.area, status: g.status, publishedRevision: g.published?.revision,
    })), limit))
  })

  const ownerPath = '/owner/gyms/:gym'
  routes.use(ownerPath, signedIn, personal, requireOwner(models), noQuery)
  routes.get(ownerPath, async (_req, res) => {
    const gym = await Gym.findById(res.locals.gymId).lean()
    if (!gym) return missing(res)
    res.json({
      id: String(gym._id), ...listing(gym.draft), status: gym.status,
      publishedRevision: gym.published?.revision, reason: gym.reason,
    })
  })

  routes.patch(ownerPath, async (req, res) => {
    const input = changes.safeParse(req.body)
    if (!input.success) return invalid(res)
    const { revision, ...fields } = input.data
    const update = Object.fromEntries(Object.entries(fields).map(([key, value]) => ['draft.' + key, value]))
    const gym = await Gym.findOneAndUpdate(
      { _id: res.locals.gymId, 'draft.revision': revision, status: { $ne: 'pending' } },
      { $set: { ...update, status: 'draft' }, $inc: { 'draft.revision': 1 }, $unset: { reason: 1 } },
      { returnDocument: 'after' },
    ).lean()
    if (!gym) throw new Conflict()
    res.json({ id: String(gym._id), ...listing(gym.draft), status: gym.status, publishedRevision: gym.published?.revision })
  })

  routes.post(ownerPath + '/plans', async (req, res) => {
    const input = planInput.safeParse(req.body)
    if (!input.success) return invalid(res)
    const { revision, ...terms } = input.data
    const plan = { id: new Types.ObjectId().toString(), ...terms, revision: revision + 1 }
    const result = await Gym.updateOne(
      { _id: res.locals.gymId, 'draft.revision': revision, status: { $ne: 'pending' } },
      { $push: { 'draft.plans': plan }, $inc: { 'draft.revision': 1 }, $set: { status: 'draft' }, $unset: { reason: 1 } },
    )
    if (!result.matchedCount) throw new Conflict()
    res.status(201).json(plan)
  })

  routes.post(ownerPath + '/reviews', async (req, res) => {
    const input = submission.safeParse(req.body)
    if (!input.success) return invalid(res)
    const review = await Gym.db.transaction(async session => {
      const gym = await Gym.findOneAndUpdate({
        _id: res.locals.gymId, 'draft.revision': input.data.revision,
        'draft.plans.0': { $exists: true }, status: { $in: ['draft', 'rejected'] },
      }, { $set: { status: 'pending' }, $unset: { reason: 1 } }, { session }).lean()
      if (!gym) throw new Conflict()
      return new Review({
        ...input.data, gymId: gym._id, submittedBy: res.locals.actor._id,
        status: 'pending', snapshot: listing(gym.draft),
      }).save({ session })
    })
    res.status(201).json({ id: review.id, revision: review.revision, status: review.status })
  })

  routes.use('/admin/reviews', signedIn, reviewer)
  routes.get('/admin/reviews', async (req, res) => {
    const input = queue.safeParse(req.query)
    if (!input.success) return invalid(res)
    const { status, limit, cursor } = input.data
    const rows = await Review.find({ ...(status && { status }), ...(cursor && { _id: { $gt: cursor } }) })
      .select('gymId snapshot.name revision submittedAt status').sort({ _id: 1 }).limit(limit + 1).lean()
    res.json(paginate(rows.map(row => ({
      id: String(row._id), gymId: String(row.gymId), name: row.snapshot.name,
      revision: row.revision, submittedAt: row.submittedAt, status: row.status,
    })), limit))
  })

  routes.get('/admin/reviews/:review', noQuery, async (req, res) => {
    if (!objectId.safeParse(req.params.review).success) return invalid(res)
    const row = await Review.findById(req.params.review).lean()
    if (!row) return missing(res)
    res.json({
      id: String(row._id), gymId: String(row.gymId), name: row.snapshot.name, revision: row.revision,
      submittedAt: row.submittedAt, status: row.status, snapshot: listing(row.snapshot),
      evidenceType: row.evidenceType, evidence: row.evidence, reason: row.reason, decidedAt: row.decidedAt,
    })
  })

  routes.post('/admin/reviews/:review/decision', noQuery, async (req, res) => {
    const input = decision.safeParse(req.body)
    const id = objectId.safeParse(req.params.review)
    if (!input.success || !id.success) return invalid(res)
    const actor = res.locals.actor
    const { revision, reason } = input.data
    const approved = input.data.decision === 'approve'
    const status = approved ? 'approved' : 'rejected'
    const outcome = await Gym.db.transaction(async session => {
      const row = await Review.findById(id.data).session(session).lean()
      if (!row) return 'missing'
      if (!canReview(actor, String(row.submittedBy)) ||
        await Grant.exists({ gymId: row.gymId, userId: actor._id, active: true }).session(session)) return 'forbidden'
      if (row.revision !== revision || row.status !== 'pending') throw new Conflict()
      const updated = await Review.updateOne({ _id: row._id, status: 'pending', revision },
        { $set: { status, reviewerId: actor._id, decidedAt: new Date(), reason: approved ? undefined : reason } }, { session })
      if (!updated.matchedCount) throw new Conflict()
      // A rejected submission keeps its immutable revision. Even an evidence-only retry gets a new one.
      const gym = await Gym.updateOne({ _id: row.gymId, 'draft.revision': revision, status: 'pending' },
        approved ? { $set: { status, published: listing(row.snapshot) } }
          : { $set: { status, reason }, $inc: { 'draft.revision': 1 } }, { session })
      if (!gym.matchedCount) throw new Conflict()
      return 'saved'
    })
    if (outcome === 'missing') return missing(res)
    if (outcome === 'forbidden') return forbidden(res)
    res.json({ id: id.data, status, revision })
  })

  const conflicts: ErrorRequestHandler = (error, _req, res, next) => {
    if (error instanceof Conflict || error.code === 11000) {
      return fail(res, 409, 'CONFLICT', 'Check the latest revision and review status. Submission requires a plan.')
    }
    next(error)
  }
  routes.use(conflicts)
  return routes
}

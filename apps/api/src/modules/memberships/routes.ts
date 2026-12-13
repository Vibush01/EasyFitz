import { Router, type ErrorRequestHandler, type RequestHandler, type Response } from 'express'
import { z } from 'zod'
import { membershipDecision, membershipRequest, membershipStates, paymentInput } from '@easyfittrack/profiles/gyms'
import { fail } from '../../middleware/security.js'
import { requireOwner } from '../identity/access.js'
import type { Models } from '../identity/models.js'
import { hasAccess, term, type Membership } from './model.js'

const id = z.string().regex(/^[a-f0-9]{24}$/i)
const page = z.strictObject({
  limit: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(50)).default(20),
  cursor: id.optional(),
})
const queue = page.extend({ status: z.enum(membershipStates).optional() })
const invalid = (res: Response) => fail(res, 422, 'INVALID_INPUT', 'Check the membership details.')
const missing = (res: Response) => fail(res, 404, 'NOT_FOUND', 'Record unavailable.')
const conflict = (res: Response) => fail(res, 409, 'MEMBERSHIP_CONFLICT', 'This record changed. Refresh memberships before trying again.')

function view(row: Membership, now: Date, owner: boolean) {
  const { payment, startsAt, endsAt, requestedAt, decidedAt, plan, gymName } = row
  const expired = row.status === 'active' && endsAt && endsAt <= now
  return {
    id: String(row._id), gymId: String(row.gymId), gymName, plan, requestedAt, decidedAt, startsAt, endsAt,
    ...(owner && { memberName: row.memberName }),
    status: expired ? 'expired' : row.status, access: hasAccess(row, now),
    ...(payment && { payment: {
      amountPaise: payment.amountPaise, method: payment.method, paymentId: payment.paymentId, paidAt: payment.paidAt,
    } }),
  }
}

export function membershipRoutes(models: Models, signedIn: RequestHandler, clock: () => Date) {
  const routes = Router()
  const { Gym, Membership } = models
  const personal: RequestHandler = (req, res, next) => {
    if (res.locals.actor.reviewer) return fail(res, 403, 'PERSONAL_ONLY', 'Use a personal account.')
    if (req.get('X-CSRF-Token') && req.get('X-CSRF-Token') !== req.session.csrf) {
      return fail(res, 403, 'SESSION_CHANGED', 'Session changed. Reload the page.')
    }
    if (req.method === 'POST' && Object.keys(req.query).length) return invalid(res)
    next()
  }
  const owner = [signedIn, personal, requireOwner(models)]
  const path = '/owner/gyms/:gym/memberships'

  routes.post('/gyms/:gym/memberships', signedIn, personal, async (req, res) => {
    const parsed = membershipRequest.safeParse(req.body)
    if (!parsed.success || !id.safeParse(req.params.gym).success) return invalid(res)
    const gym = await Gym.findById(req.params.gym).select('published').lean()
    const plan = gym?.published?.plans.find(item => item.id === parsed.data.planId)
    if (!gym?.published || !plan) return missing(res)
    if (plan.revision !== parsed.data.planRevision) {
      return fail(res, 409, 'OFFER_CHANGED', 'This plan changed. Reload the listing and check its terms.')
    }
    const actor = res.locals.actor
    const scope = { gymId: gym._id, userId: actor._id }
    const now = clock()
    if (await models.Grant.exists({ ...scope, active: true })) {
      return fail(res, 403, 'OWN_GYM', 'You already manage this gym.')
    }
    if (!plan.pricePaise && await Membership.exists({ ...scope, 'plan.pricePaise': 0, startsAt: { $exists: true } })) {
      return fail(res, 409, 'TRIAL_USED', 'You have already used a free trial at this gym.')
    }
    // Release the unique open slot on renewal. Access never depends on this cleanup.
    await Membership.updateOne({ ...scope, status: 'active', endsAt: { $lte: now } }, { $set: { status: 'expired' } })
    try {
      const row = await Membership.create({
        ...scope, plan, memberName: actor.name, gymName: gym.published.name, requestedAt: now, status: 'requested',
      })
      res.status(201).json(view(row.toObject(), now, false))
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error
      fail(res, 409, 'ALREADY_JOINED', 'You have a request or membership here. Check My memberships.')
    }
  })

  function list(forOwner: boolean): RequestHandler {
    return async (req, res) => {
      const input = queue.safeParse(req.query)
      if (!input.success) return invalid(res)
      const { limit, cursor, status } = input.data
      if (!forOwner && status) return invalid(res)
      const now = clock()
      const filter = status === 'expired'
        ? { $or: [{ status: 'expired' as const }, { status: 'active' as const, endsAt: { $lte: now } }] }
        : status === 'active' ? { status, startsAt: { $lte: now }, endsAt: { $gt: now } }
        : status ? { status } : {}
      const rows = await Membership.find({
        ...(forOwner ? { gymId: res.locals.gymId } : { userId: res.locals.actor._id }),
        ...filter, ...(cursor && { _id: { $gt: cursor } }),
      }).sort({ _id: 1 }).limit(limit + 1).lean()
      const items = rows.slice(0, limit).map(row => view(row, now, forOwner))
      res.json({ items, nextCursor: rows.length > limit ? items.at(-1)?.id : null })
    }
  }

  routes.get('/me/memberships', signedIn, personal, list(false))
  routes.get(path, ...owner, list(true))

  routes.post(path + '/:id/decision', ...owner, async (req, res) => {
    const input = membershipDecision.safeParse(req.body)
    if (!input.success || !id.safeParse(req.params.id).success) return invalid(res)
    const scope = { _id: req.params.id, gymId: res.locals.gymId }
    const row = await Membership.findOne(scope).lean()
    if (!row) return missing(res)
    if (row.status !== 'requested') return conflict(res)
    const now = clock()
    const status = input.data.decision === 'reject' ? 'rejected' : row.plan.pricePaise ? 'awaitingPayment' : 'active'
    const updated = await Membership.findOneAndUpdate({ ...scope, status: 'requested' }, {
      $set: { status, decidedAt: now, decidedBy: res.locals.actor._id, ...(status === 'active' && term(now, row.plan)) },
    }, { returnDocument: 'after' }).lean()
    if (!updated) return conflict(res)
    res.json(view(updated, now, true))
  })

  routes.post(path + '/:id/payment', ...owner, async (req, res) => {
    const input = paymentInput.safeParse(req.body)
    if (!input.success || !id.safeParse(req.params.id).success) return invalid(res)
    const scope = { _id: req.params.id, gymId: res.locals.gymId }
    const row = await Membership.findOne(scope).lean()
    if (!row) return missing(res)
    const now = clock()
    const { amountPaise, method, paymentId } = input.data
    if (row.status === 'awaitingPayment') {
      if (amountPaise !== row.plan.pricePaise) {
        return fail(res, 422, 'FULL_PAYMENT_REQUIRED', 'Confirm the exact agreed amount in full.')
      }
      const updated = await Membership.findOneAndUpdate({ ...scope, status: 'awaitingPayment' }, {
        $set: {
          status: 'active', ...term(now, row.plan),
          payment: { ...input.data, confirmedBy: res.locals.actor._id, paidAt: now },
        },
      }, { returnDocument: 'after' }).lean()
      if (updated) return res.json(view(updated, now, true))
    }
    // A concurrent retry may have read the row just before the winning write.
    const latest = row.payment ? row : await Membership.findOne(scope).lean()
    const paid = latest?.payment
    if (latest && paid?.paymentId === paymentId && paid.amountPaise === amountPaise && paid.method === method) {
      return res.json(view(latest, clock(), true))
    }
    conflict(res)
  })
  const duplicate: ErrorRequestHandler = (error, _req, res, next) => {
    if (error.code === 11000) return conflict(res)
    next(error)
  }
  routes.use(duplicate)
  return routes
}

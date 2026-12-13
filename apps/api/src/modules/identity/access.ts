import type { RequestHandler } from 'express'
import type { Actor, Models } from './models.js'
import { fail } from '../../middleware/security.js'

export async function currentUser(models: Models, actor: Actor) {
  const id = actor._id.toString()
  if (actor.reviewer) return { id, name: actor.name, views: ['admin'], gymIds: [] }
  const gymIds = (await models.Grant.distinct('gymId', { userId: actor._id, active: true })).map(String)
  const views = ['member']
  if (await models.Trainer.exists({ userId: actor._id })) views.unshift('trainer')
  if (gymIds.length) views.unshift('owner')
  return { id, name: actor.name, views, gymIds }
}

// Mount after signedIn. Child queries must use this server-checked gym ID too.
export function requireOwner(models: Models): RequestHandler {
  return async (req, res, next) => {
    const actor: Actor = res.locals.actor
    const gymId = req.params.gym
    if (typeof gymId !== 'string' || !/^[a-f\d]{24}$/i.test(gymId)) {
      return fail(res, 422, 'INVALID_GYM', 'Invalid gym ID.')
    }
    if (actor.reviewer || !await models.Grant.exists({ gymId, userId: actor._id, active: true })) {
      return fail(res, 404, 'NOT_FOUND', 'Gym unavailable.')
    }
    res.locals.gymId = gymId
    next()
  }
}

export function canReview(actor: Pick<Actor, 'reviewer' | '_id'>, submittedBy: string) {
  return actor.reviewer && actor._id.toString() !== submittedBy
}

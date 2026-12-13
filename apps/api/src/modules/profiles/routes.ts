import { personal } from '../personal.js'
import { Router } from 'express'
import { fitnessSchema, profilePatch, trainerSchema } from '@easyfittrack/profiles'
import { fail } from '../../middleware/security.js'
import type { Models } from '../identity/models.js'

const trainerFields = 'summary yearsExperience specializations seekingGymWork verified -_id'

export function profileRoutes({ User, Trainer }: Models) {
  const router = Router()
  router.use(personal)
  router.use((req, res, next) => {
    if (Object.keys(req.query).length) return fail(res, 422, 'INVALID_QUERY', 'Unexpected query fields.')
    next()
  })

  router.get('/profile', (_req, res) => {
    res.json(res.locals.actor.fitness ?? null)
  })

  router.patch('/profile', async (req, res) => {
    const patch = profilePatch.safeParse(req.body)
    if (!patch.success) return fail(res, 422, 'INVALID_PROFILE', 'Check the fitness preferences.')
    const actor = res.locals.actor
    const merged = { ...actor.fitness, ...patch.data }
    if (merged.gymIntent !== 'Find a gym') {
      delete merged.area
      delete merged.radiusKm
    }
    const result = fitnessSchema.safeParse(merged)
    if (!result.success) return fail(res, 422, 'INVALID_PROFILE', 'Check your goals and gym preferences.')

    // Replace the whole embedded value so an opt-out removes both location fields.
    const saved = await User.updateOne(
      { _id: actor._id, __v: actor.__v, disabled: false, reviewer: false },
      { $set: { fitness: result.data }, $inc: { __v: 1 } },
    )
    if (!saved.matchedCount) return fail(res, 409, 'STALE_PROFILE', 'Profile changed. Reload and try again.')
    res.json(result.data)
  })

  router.get('/trainer', async (_req, res) => {
    res.json(await Trainer.findOne({ userId: res.locals.actor._id }).select(trainerFields).lean())
  })

  router.put('/trainer', async (req, res) => {
    const result = trainerSchema.safeParse(req.body)
    if (!result.success) return fail(res, 422, 'INVALID_TRAINER', 'Check the professional profile fields.')
    const saved = await Trainer.findOneAndUpdate(
      { userId: res.locals.actor._id },
      { $set: result.data, $setOnInsert: { verified: false } },
      { upsert: true, returnDocument: 'after', includeResultMetadata: true },
    ).select(trainerFields)
    res.status(saved.lastErrorObject?.upserted ? 201 : 200).json(saved.value)
  })
  return router
}

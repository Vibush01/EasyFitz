import type { RequestHandler } from 'express'
import { chatId, staffAction, type Staff } from '@easyfittrack/profiles/chat'
import { fail } from '../../middleware/security.js'
import type { Models } from '../identity/models.js'
import type { Submission } from './models.js'

export async function staffByApplication(models: Models, rows: Submission[]) {
  const ids = rows.filter(row => row.status === 'accepted').map(row => row._id)
  const result = new Map<string, Staff>()
  if (ids.length) {
    const records = await models.GymTrainer.find({ applicationId: { $in: ids } })
      .select('applicationId status').sort({ _id: 1 }).lean()
    for (const record of records) {
      result.set(String(record.applicationId), { id: String(record._id), status: record.status })
    }
  }
  return result
}

export function manageStaff(models: Models, owner: boolean, clock: () => Date): RequestHandler {
  const { Application, Vacancy, Trainer, Gym, GymTrainer, Grant, User } = models
  return async (req, res) => {
    const input = staffAction.safeParse(req.body)
    if (!input.success || !chatId.safeParse(req.params.id).success) {
      return fail(res, 422, 'INVALID_INPUT', 'Check the staff action.')
    }
    const missing = () => fail(res, 404, 'NOT_FOUND', 'Application unavailable.')
    const conflict = () => fail(res, 409, 'STAFF_CHANGED', 'Check the latest staff status. Refresh hiring.')
    const userId = res.locals.actor._id
    const row = await Application.findOne({
      _id: req.params.id, status: 'accepted', ...(owner && { gymId: res.locals.gymId }),
    }).lean()
    if (!row) return missing()
    const { gymId, trainerId, vacancyId, _id: applicationId } = row
    const trainer = await Trainer.findById(trainerId).lean()
    if (!trainer || (!owner && !trainer.userId.equals(userId))) return missing()
    const action = input.data.action
    if (action !== 'end' && owner !== (action === 'invite' || action === 'cancel')) return missing()
    const scope = { applicationId, trainerId, gymId, userId: trainer.userId }
    if (action === 'invite' || action === 'confirm') {
      if (!await Gym.exists({ _id: gymId, published: { $exists: true } }) ||
          !await Vacancy.exists({ _id: vacancyId, gymId }) ||
          !await User.exists({ _id: trainer.userId, disabled: false, reviewer: false }) ||
          await Grant.exists({ gymId, userId: trainer.userId, active: true })) return missing()
    }
    if (input.data.action === 'invite') {
      const latest = await GymTrainer.findOne(scope).sort({ _id: -1 }).lean()
      if ((latest ? String(latest._id) : null) !== input.data.previous) return conflict()
      try {
        const record = await GymTrainer.create({ ...scope, invitedBy: userId, invitedAt: clock(), status: 'invited' })
        res.status(201).json({ id: record.id, status: record.status })
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error
        conflict()
      }
      return
    }
    const status = { confirm: 'active', cancel: 'cancelled', decline: 'declined', end: 'ended' }[input.data.action]
    const record = await GymTrainer.findOneAndUpdate({
      ...scope, _id: input.data.id, status: action === 'end' ? 'active' : 'invited',
    }, { $set: { status, ...(status === 'active' ? { startedAt: clock() } : { closedAt: clock(), closedBy: userId }) } },
    { returnDocument: 'after' })
    if (!record) return conflict()
    res.json({ id: record.id, status: record.status })
  }
}

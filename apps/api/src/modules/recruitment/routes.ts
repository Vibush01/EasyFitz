import { manageStaff, staffByApplication } from './staff.js'
import { Router, type RequestHandler, type Response } from 'express'
import { z } from 'zod'
import { applicationInput, decisionInput, vacancyInput } from '@easyfittrack/profiles/recruitment'
import { fail } from '../../middleware/security.js'
import { requireOwner } from '../identity/access.js'
import type { Models } from '../identity/models.js'
import { history as page, personal } from '../personal.js'
import { applicationFor, type Job, type Submission } from './models.js'

const id = z.string().regex(/^[a-f0-9]{24}$/i)
const jobs = page.extend({ gym: id.optional() })
const queue = page.extend({ vacancy: id.optional() })
const invalid = (res: Response) => fail(res, 422, 'INVALID_INPUT', 'Check the vacancy or application details.')
const missing = (res: Response) => fail(res, 404, 'NOT_FOUND', 'Record unavailable.')
const conflict = (res: Response) => fail(res, 409, 'CONFLICT', 'This application changed. Refresh and check its status.')
const trainerRequired = (res: Response) => fail(res, 403, 'TRAINER_REQUIRED', 'Create a trainer profile first.')
const noQuery: RequestHandler = (req, res, next) => Object.keys(req.query).length ? invalid(res) : next()
const list = <T extends { id: string }>(rows: T[], limit: number) => ({
  items: rows.slice(0, limit), nextCursor: rows.length > limit ? rows[limit - 1]!.id : null,
})

function vacancy(row: Job, gym: { name: string, area: string }) {
  const { title, description, verifiedOnly, publishedAt } = row
  return { id: String(row._id), gymId: String(row.gymId), gymName: gym.name, area: gym.area, title, description, verifiedOnly, publishedAt }
}

function application(row: Submission, owner = false) {
  const { gymName, title, message, status, submittedAt, decidedAt } = row
  return {
    id: String(row._id), vacancyId: String(row.vacancyId), gymId: String(row.gymId),
    gymName, title, message, status, submittedAt, decidedAt,
    ...(owner && { applicant: row.applicant }),
  }
}

export function recruitmentRoutes(models: Models, signedIn: RequestHandler, clock: () => Date) {
  const routes = Router()
  const { Gym, Vacancy, Application, Trainer } = models
  const ownerPath = '/owner/gyms/:gym'
  const published: RequestHandler = async (_req, res, next) => {
    const gym = await Gym.findById(res.locals.gymId).select('published.name published.area').lean()
    if (!gym?.published) return fail(res, 403, 'GYM_UNVERIFIED', 'Gym verification is required for hiring.')
    res.locals.listing = gym.published
    next()
  }
  const owner = [signedIn, personal, requireOwner(models), published]

  routes.post(ownerPath + '/applications/:id/staff', ...owner, noQuery, manageStaff(models, true, clock))
  routes.post('/me/applications/:id/staff', signedIn, personal, noQuery, manageStaff(models, false, clock))

  routes.post(ownerPath + '/vacancies', ...owner, noQuery, async (req, res) => {
    const input = vacancyInput.safeParse(req.body)
    const key = z.uuid().optional().safeParse(req.get('Idempotency-Key'))
    if (!input.success || !key.success) return invalid(res)
    const fields = { gymId: res.locals.gymId, requestKey: key.data, ...input.data }
    try {
      const saved = await Vacancy.create({ ...fields, publishedAt: clock() })
      res.status(201).json(vacancy(saved.toObject(), res.locals.listing))
    } catch (err) {
      if (!key.data || (err as { code?: number }).code !== 11000) throw err
      const saved = await Vacancy.findOne(fields).lean()
      if (!saved) return fail(res, 409, 'REUSED_KEY', 'Another vacancy was published. Refresh hiring.')
      res.json(vacancy(saved, res.locals.listing))
    }
  })

  routes.get('/vacancies', signedIn, async (req, res) => {
    const input = jobs.safeParse(req.query)
    if (!input.success) return invalid(res)
    const { cursor, limit, gym } = input.data
    // Draft edits never replace the approved gym identity on the job board.
    const gyms = await Gym.find({ ...(gym && { _id: gym }), published: { $exists: true } })
      .select('published.name published.area').lean()
    const listings = new Map(gyms.map(g => [String(g._id), g.published!]))
    const rows = await Vacancy.find({
      gymId: { $in: gyms.map(g => g._id) }, ...(cursor && { _id: { $gt: cursor } }),
    }).sort({ _id: 1 }).limit(limit + 1).lean()
    res.json(list(rows.map(row => vacancy(row, listings.get(String(row.gymId))!)), limit))
  })

  routes.post('/vacancies/:vacancy/applications', signedIn, personal, noQuery, async (req, res) => {
    const input = applicationInput.safeParse(req.body)
    if (!input.success || !id.safeParse(req.params.vacancy).success) return invalid(res)
    const actor = res.locals.actor
    const trainer = await Trainer.findOne({ userId: actor._id }).lean()
    if (!trainer) return trainerRequired(res)
    const job = await Vacancy.findById(req.params.vacancy).lean()
    if (!job) return missing(res)
    const gym = await Gym.findById(job.gymId).select('published.name').lean()
    if (!gym?.published) return missing(res)
    if (job.verifiedOnly && !trainer.verified) {
      return fail(res, 403, 'VERIFICATION_REQUIRED', 'This vacancy requires a verified trainer.')
    }
    try {
      const saved = await Application.create({
        ...applicationFor(job, gym.published.name, actor.name, trainer, clock()), ...input.data,
      })
      res.status(201).json(application(saved.toObject()))
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err
      fail(res, 409, 'ALREADY_APPLIED', 'You already applied. Refresh to see your application.')
    }
  })

  routes.get('/me/applications', signedIn, personal, async (req, res) => {
    const query = page.safeParse(req.query)
    if (!query.success) return invalid(res)
    const trainer = await Trainer.exists({ userId: res.locals.actor._id })
    if (!trainer) return trainerRequired(res)
    const { cursor, limit } = query.data
    const rows = await Application.find({
      trainerId: trainer._id, ...(cursor && { _id: { $gt: cursor } }),
    }).sort({ _id: 1 }).limit(limit + 1).lean()
    const staff = await staffByApplication(models, rows)
    res.json(list(rows.map(row => ({ ...application(row), staff: staff.get(String(row._id)) })), limit))
  })

  routes.get(ownerPath + '/applications', ...owner, async (req, res) => {
    const query = queue.safeParse(req.query)
    if (!query.success) return invalid(res)
    const { cursor, limit, vacancy } = query.data
    const rows = await Application.find({
      gymId: res.locals.gymId, ...(vacancy && { vacancyId: vacancy }), ...(cursor && { _id: { $gt: cursor } }),
    }).sort({ _id: 1 }).limit(limit + 1).lean()
    const staff = await staffByApplication(models, rows)
    res.json(list(rows.map(row => ({ ...application(row, true), staff: staff.get(String(row._id)) })), limit))
  })

  routes.post(ownerPath + '/applications/:id/decision', ...owner, noQuery, async (req, res) => {
    const input = decisionInput.safeParse(req.body)
    if (!input.success || !id.safeParse(req.params.id).success) return invalid(res)
    const scope = { _id: req.params.id, gymId: res.locals.gymId }
    const current = await Application.findOne(scope).select('status').lean()
    if (!current) return missing(res)
    const status = input.data.decision
    if (current.status !== 'submitted' && !(current.status === 'shortlisted' && status !== 'shortlisted')) {
      return conflict(res)
    }
    const saved = await Application.findOneAndUpdate({ ...scope, status: current.status }, {
      $set: { status, decidedBy: res.locals.actor._id, decidedAt: clock() },
    }, { returnDocument: 'after' }).lean()
    if (!saved) return conflict(res)
    res.json(application(saved, true))
  })
  return routes
}

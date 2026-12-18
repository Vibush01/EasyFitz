import { vacancyInput } from '@easyfittrack/profiles/recruitment'
import { applicationFor } from '../modules/recruitment/models.js'
import { Types } from 'mongoose'
import { details, planInput } from '@easyfittrack/profiles/gyms'
import { fitnessSchema, trainerSchema } from '@easyfittrack/profiles'
import { day, term } from '../modules/memberships/model.js'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { Models } from '../modules/identity/models.js'
import { hashPassword } from '../modules/identity/password.js'

const roster = z.object({
  emailDomain: z.literal('easyfit.test'),
  accounts: z.array(z.object({
    id: z.string().regex(/^(admin[12]|owner[1-3]|trainer[1-4]|member[1-6])$/),
    role: z.enum(['member', 'trainer', 'owner', 'admin']),
    verified: z.boolean().optional(),
    name: z.string().regex(/^[a-zA-Z ]+$/),
  })).length(15),
})
const header = 'starting_view,name,email,password'
const invalid = () => new Error('Check the private demo sheet against the synthetic roster.')

export async function demoAccounts(directory: string) {
  const source = new URL('../../../../docs/demo/roster.json', import.meta.url)
  const { accounts, emailDomain } = roster.parse(JSON.parse(await readFile(source, 'utf8')))
  if (new Set(accounts.map(a => a.id)).size !== accounts.length ||
    accounts.some(a => !a.id.startsWith(a.role) || (a.role === 'trainer') !== (a.verified !== undefined))) throw invalid()

  const file = join(directory, 'demo-logins.csv')
  const rows = accounts.map(a => [a.role, a.name, a.id + '@' + emailDomain].join(','))
  await mkdir(directory, { recursive: true, mode: 0o700 })
  try {
    const lines = rows.map(row => row + ',' + randomBytes(24).toString('base64url'))
    await writeFile(file, [header, ...lines, ''].join('\n'), { flag: 'wx', mode: 0o600 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
  }
  const [columns, ...lines] = (await readFile(file, 'utf8')).trimEnd().split(/\r?\n/)
  if (columns !== header || lines.length !== rows.length) throw invalid()
  const passwords = new Set<string>()
  return accounts.map((account, index) => {
    const line = lines.find(item => item.startsWith(rows[index] + ','))
    const password = line?.split(',')[3]
    if (!password || line?.split(',').length !== 4 || password.length < 12 ||
        password.length > 128 || passwords.has(password)) throw invalid()
    passwords.add(password)
    return { ...account, email: account.id + '@' + emailDomain, password }
  })
}

// Called only for a replica created by this process. Never accept an operator-supplied URI.
export async function provisionDemo(models: Models, directory: string, withChat = false) {
  const db = models.User.db
  if (process.env.NODE_ENV === 'production' || db.name !== 'easyfittrack_demo' ||
      db.host !== '127.0.0.1') throw new Error('Demo provisioning requires an isolated local replica.')
  const accounts = await demoAccounts(directory)
  for (const { id, name, email, role, password, verified } of accounts) {
    if (await models.User.exists({ demoId: id })) continue
    const passwordHash = await hashPassword(password)
    await db.transaction(async session => {
      const reviewer = role === 'admin'
      const user = new models.User({
        demoId: id, email, name, passwordHash, reviewer,
        fitness: id === 'member1' ? fitnessSchema.parse({
          goals: ['Stay consistent'], primaryGoal: 'Stay consistent', experience: 'Beginner',
          setting: 'Home', gymIntent: 'No gym needed', equipment: ['Bodyweight'],
        }) : undefined,
      })
      await user.save({ session })
      if (role === 'trainer') {
        const details = trainerSchema.parse({
          summary: 'I coach small groups and help beginners build confidence.',
          yearsExperience: verified ? 4 : 1, specializations: ['Strength', 'Mobility'],
          seekingGymWork: true,
        })
        await new models.Trainer({ userId: user._id, ...details, verified }).save({ session })
      }
      if (reviewer) {
        await new models.Audit({ event: 'demo-reviewer-created', userId: user._id }).save({ session })
      }
    })
  }
  await provisionGyms(models)
  if (withChat) await provisionChat(models)
}

// The interactive demo adds past hiring and messages. API tests can start
// from the smaller recruitment roster when exercising first-time applications.
async function provisionChat(models: Models) {
  const { User, Trainer, Vacancy, Gym, Grant, Application, GymTrainer, Membership, Thread, Message } = models
  const trainer = await User.findOne({ demoId: 'trainer1' }).orFail()
  const profile = await Trainer.findOne({ userId: trainer._id }).orFail()
  for (const suffix of ['A', 'B']) {
    const job = await Vacancy.findOne({ demoId: 'coach' + suffix }).orFail()
    const gym = await Gym.findById(job.gymId).orFail()
    const grant = await Grant.findOne({ gymId: gym._id, active: true }).orFail()
    const startedAt = new Date(Date.now() - 60 * day)
    await User.db.transaction(async session => {
      if (await Application.exists({ vacancyId: job._id, trainerId: profile._id }).session(session)) return
      const application = await new Application({
        ...applicationFor(job.toObject(), gym.published!.name, trainer.name, profile.toObject(), startedAt),
        status: 'accepted', decidedAt: startedAt, decidedBy: grant.userId,
      }).save({ session })
      const staff = await new GymTrainer({
        gymId: gym._id, trainerId: profile._id, userId: trainer._id, applicationId: application._id,
        invitedBy: grant.userId, invitedAt: startedAt, startedAt, status: 'active',
      }).save({ session })
      const samples = suffix === 'A' ? ['member4/A30', 'member5/A30'] : ['member4/B30', 'member6/B30']
      for (const demoId of samples) {
        const term = await Membership.findOne({ demoId }).session(session).orFail()
        const history = staff.id + '/' + term.id
        const sentAt = new Date(term.startsAt!.getTime() + 3600000)
        const thread = await new Thread({
          gymId: gym._id, trainer: trainer._id, partner: term.userId, kind: 'member', history,
          last: 2, updated: sentAt, trainerRead: 2, partnerRead: 1,
        }).save({ session })
        const exchange = suffix === 'A' ?
          ['Where does the strength session start?', 'Meet by the squat racks at 7 am. I’ll bring the bands.'] :
          ['Is there space in the evening group?', 'Yes, there’s a spot in the 6 pm session upstairs.']
        for (const [index, text] of exchange.entries()) {
          await new Message({ thread: thread._id, sender: index ? trainer._id : term.userId,
            history, requestId: randomUUID(), sequence: index + 1, text,
            sentAt: new Date(sentAt.getTime() - (1 - index) * 60000),
          }).save({ session })
        }
      }
    })
  }
}

const businesses = z.object({
  vacancies: z.array(vacancyInput.extend({ id: z.string(), gym: z.string() })).length(2),
  applications: z.array(z.strictObject({
    vacancy: z.string(), applicant: z.string(), status: z.enum(['submitted', 'shortlisted']),
  })).length(2),
  memberships: z.array(z.strictObject({
    user: z.string(), plan: z.string(), status: z.enum(['requested', 'awaitingPayment', 'active', 'expired']),
    startDay: z.number().int().optional(), paidPaise: z.number().int().positive().optional(),
  })).length(7),
  gyms: z.array(z.object({
    id: z.string(), name: z.string(), area: z.string(), owner: z.string(),
    status: z.enum(['verified', 'pending', 'draft']), reviewer: z.string().optional(),
  })).length(4),
  plans: z.array(z.object({ id: z.string(), gym: z.string(), days: z.number(), pricePaise: z.number() })).length(4),
})

async function provisionGyms({ Gym, Grant, Review, User, Membership, Trainer, Vacancy, Application }: Models) {
  const source = new URL('../../../../docs/demo/roster.json', import.meta.url)
  const { gyms, plans, memberships, vacancies, applications } = businesses.parse(JSON.parse(await readFile(source, 'utf8')))
  const users = await User.find({ demoId: { $exists: true } }).select('demoId name reviewer').lean()
  const identities = new Map(users.map(user => [user.demoId, user]))
  await Gym.db.transaction(async session => {
    for (const item of gyms) {
      if (await Gym.exists({ demoId: item.id }).session(session)) continue
      const owner = identities.get(item.owner)
      const reviewer = identities.get(item.reviewer)
      const plan = plans.find(p => p.gym === item.id)
      const approved = item.status === 'verified'
      if (!owner || owner.reviewer || !plan || (approved && !reviewer?.reviewer)) {
        throw new Error('Invalid synthetic gym references.')
      }
      const terms = planInput.parse({
        revision: 1, title: 'Monthly access', durationValue: plan.days, durationUnit: 'days',
        pricePaise: plan.pricePaise,
      })
      const draft = {
        ...details.parse({ name: item.name, area: item.area,
          description: 'A neighbourhood gym in ' + item.area + ' with strength equipment and group classes.' }),
        revision: 1, plans: [{ ...terms, id: new Types.ObjectId().toString() }],
      }
      const status = approved ? 'approved' : item.status
      const gym = await new Gym({
        demoId: item.id, draft, status, published: approved ? draft : undefined,
      }).save({ session })
      await new Grant({ userId: owner._id, gymId: gym._id, active: true }).save({ session })
      if (status !== 'draft') {
        const now = new Date()
        await new Review({
          gymId: gym._id, revision: 1, snapshot: draft, status,
          submittedBy: owner._id, submittedAt: now, evidenceType: 'reference', evidence: 'DEMO-GYM-' + item.id,
          reviewerId: reviewer?._id, decidedAt: approved ? now : undefined,
        }).save({ session })
      }
    }
    const anchor = Date.now()
    for (const sample of memberships) {
      const demoId = sample.user + '/' + sample.plan
      if (await Membership.exists({ demoId }).session(session)) continue
      const sourcePlan = plans.find(p => p.id === sample.plan)
      const business = gyms.find(g => g.id === sourcePlan?.gym)
      const member = identities.get(sample.user)
      const owner = business && identities.get(business.owner)
      if (!business || !member || member.reviewer || !owner || !sourcePlan) throw invalid()
      const gym = await Gym.findOne({ demoId: business.id }).session(session).lean()
      const plan = gym?.published?.plans.find(p => p.revision === 1)
      if (!gym?.published || !plan || plan.pricePaise !== sourcePlan.pricePaise) throw invalid()
      const paid = sample.status === 'active' || sample.status === 'expired'
      const start = new Date(anchor + (sample.startDay ?? 0) * day)
      const dates = term(start, plan)
      if (paid && (sample.startDay === undefined || sample.paidPaise !== plan.pricePaise ||
        (dates.endsAt.getTime() <= anchor) !== (sample.status === 'expired'))) throw invalid()
      await new Membership({
        demoId, gymId: gym._id, gymName: gym.published.name, userId: member._id, memberName: member.name,
        plan, status: sample.status, requestedAt: new Date(start.getTime() - 2 * 3600000),
        ...(sample.status !== 'requested' && { decidedBy: owner._id, decidedAt: new Date(start.getTime() - 3600000) }),
        ...(paid && { ...dates, payment: {
          amountPaise: sample.paidPaise, confirmedBy: owner._id, method: 'cash', paymentId: randomUUID(), paidAt: start,
        } }),
      }).save({ session })
    }
    for (const { id, gym: gymKey, ...details } of vacancies) {
      const gym = await Gym.findOne({ demoId: gymKey }).session(session).lean()
      if (!gym?.published) throw new Error('Demo vacancy requires a published gym.')
      const job = await Vacancy.findOneAndUpdate({ demoId: id }, {
        $setOnInsert: { gymId: gym._id, publishedAt: new Date(anchor), ...details },
      }, { upsert: true, returnDocument: 'after', session }).lean()
      if (!job || !job.gymId.equals(gym._id)) throw new Error('Invalid demo vacancy.')
      for (const sample of applications.filter(row => row.vacancy === id)) {
        const user = identities.get(sample.applicant)
        const owner = identities.get(gyms.find(g => g.id === gymKey)?.owner)
        if (!user || !owner) throw new Error('Invalid demo applicant or owner.')
        const profile = await Trainer.findOne({ userId: user._id }).session(session).lean()
        if (!profile || (job.verifiedOnly && !profile.verified)) throw new Error('Ineligible demo trainer.')
        const fields = applicationFor(job, gym.published.name, user.name, profile, new Date(anchor))
        await Application.updateOne({ trainerId: profile._id, vacancyId: job._id }, {
          $setOnInsert: { _id: new Types.ObjectId(), ...fields, status: sample.status, ...(sample.status === 'shortlisted' && {
            decidedBy: owner._id, decidedAt: new Date(anchor),
          }) },
        }, { upsert: true, session })
      }
    }
  })
}

import { createHash } from 'node:crypto'
import type { ClientSession } from 'mongoose'
import type { ChatContact, ChatGym, ChatView } from '@easyfittrack/profiles/chat'
import { day, hasAccess, type Membership } from '../memberships/model.js'
import type { Models } from '../identity/models.js'
import type { Thread } from './models.js'

export type Context = { user: string, view: ChatView, gym: string }
type Term = Pick<Membership, '_id' | 'userId' | 'gymId' | 'status' | 'startsAt' | 'endsAt'>
type Period = { first: string, current: string, end: number, writable: boolean, boundary: string }
const grace = 15 * day

// Walk activated terms in chronological order. A missed renewal permanently
// changes the series even when nobody visited chat during the gap.
function periods(rows: Term[], now: Date, groupBy: 'userId' | 'gymId') {
  const result = new Map<string, Period>()
  for (const row of rows) {
    if (!row.startsAt || !row.endsAt || row.startsAt > now || row.endsAt <= row.startsAt) continue
    const key = String(row[groupBy])
    const previous = result.get(key)
    const writable = hasAccess(row, now)
    const end = row.endsAt.getTime()
    if (!writable && end > now.getTime()) continue
    result.set(key, {
      current: String(row._id), end, writable,
      first: previous && row.startsAt.getTime() < previous.end + grace ? previous.first : String(row._id),
      boundary: new Date(writable ? end : end + grace).toISOString(),
    })
  }
  for (const [key, period] of result) if (period.end + grace <= now.getTime()) result.delete(key)
  return result
}

function terms(models: Models, filter: { userId?: string, gymId?: string }, session: ClientSession | null = null) {
  return models.Membership.find({ ...filter, status: { $in: ['active', 'expired'] } })
    .select('userId gymId status startsAt endsAt').sort({ startsAt: 1, _id: 1 }).session(session).lean()
}

export async function gymsFor(models: Models, user: string, view: ChatView, now: Date): Promise<ChatGym[]> {
  const memberships = view === 'member' ? periods(await terms(models, { userId: user }), now, 'gymId') : new Map<string, Period>()
  const ids = view === 'owner' ? await models.Grant.distinct('gymId', { userId: user, active: true }) :
    view === 'trainer' ? await models.GymTrainer.distinct('gymId', { userId: user, status: 'active', startedAt: { $lte: now } }) :
      [...memberships.keys()]
  const gyms = await models.Gym.find({ _id: { $in: ids }, published: { $exists: true } })
    .select('published.name').sort({ 'published.name': 1, _id: 1 }).lean()
  return gyms.map(row => {
    const id = String(row._id)
    const period = memberships.get(id)
    return { id, name: row.published!.name, readOnly: !!period && !period.writable, boundary: period?.boundary ?? null }
  })
}

export type Access = {
  contact: ChatContact
  key: { gymId: string, trainer: string, partner: string, kind: 'owner' | 'member' }
  staff: string
  history: string
  writable: boolean
  boundary: string | null
  thread?: Thread
}

// This is the single authorization path for discovery, history, writes and live updates.
export async function roster(models: Models, ctx: Context, now: Date, session: ClientSession | null = null) {
  const { user, gym: gymId, view } = ctx
  if (!await models.Gym.exists({ _id: gymId, published: { $exists: true } }).session(session)) return
  const coaching = view === 'trainer'
  const staff = await models.GymTrainer.find({
    gymId, status: 'active', startedAt: { $lte: now }, ...(coaching && { userId: user }),
  }).session(session).lean()
  if (coaching && !staff.length) return
  const owners = view === 'member' ? [] : await models.Grant.find({
    gymId, active: true, ...(view === 'owner' && { userId: user }),
  }).session(session).lean()
  if (view === 'owner' && !owners.length) return
  const members = view === 'owner' ? new Map<string, Period>() :
    periods(await terms(models, { gymId, ...(view === 'member' && { userId: user }) }, session), now, 'userId')
  if (view === 'member' && !members.has(user)) return

  const participants = coaching ? [...members.keys(), ...owners.map(row => String(row.userId))] :
    staff.map(row => String(row.userId))
  const people = await models.User.find({ _id: { $in: participants }, disabled: false, reviewer: false })
    .select('name').session(session).lean()
  const names = new Map(people.map(row => [String(row._id), row.name]))
  const threads = await models.Thread.find({
    gymId, ...(coaching ? { trainer: user } : { partner: user, kind: view }),
  }).session(session).lean()
  const byPair = new Map(threads.map(t => [[t.trainer, t.partner, t.kind].join('/'), t]))
  const result: Access[] = []
  for (const employee of staff) {
    const trainer = String(employee.userId)
    function include(partner: string, kind: 'member' | 'owner', source: string, period?: Period) {
      const id = coaching ? partner : trainer
      const name = names.get(id)
      if (!name || trainer === partner) return
      const thread = byPair.get([trainer, partner, kind].join('/'))
      const history = employee._id + '/' + source
      const writable = period?.writable ?? true
      if (!writable && (thread?.history !== history || !employee.startedAt ||
        employee.startedAt.getTime() >= period!.end)) return
      const version = createHash('sha256').update([gymId, kind, trainer, partner, history, period?.current].join('|')).digest('hex')
      result.push({
        key: { gymId, trainer, partner, kind }, staff: String(employee._id), history, writable,
        contact: { id, name, role: coaching ? kind : 'trainer', version },
        boundary: period?.boundary ?? null, thread,
      })
    }
    for (const [member, period] of members) include(member, 'member', period.first, period)
    for (const grant of owners) include(String(grant.userId), 'owner', String(grant._id))
  }
  return result
}

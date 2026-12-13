import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { connectDatabase } from '../src/db/connection.js'
import { demoAccounts, provisionDemo } from '../src/db/demo.js'
import { day, term } from '../src/modules/memberships/model.js'
import { createApi } from '../src/modules/identity/routes.js'

let db: Awaited<ReturnType<typeof connectDatabase>>
let app: ReturnType<typeof createApp>
let directory: string
const root = '/api/v1'
const owner = '/owner/gyms/'
const origin = 'http://127.0.0.1:3001'
let now = new Date()
const mine = '/me/memberships'

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'eft-memberships-'))
  db = await connectDatabase(undefined, directory)
  const { api } = createApi(db.models, 3001, false, () => now)
  now = new Date()
  app = createApp(db.ready, undefined, () => api)
}, 180_000)
afterAll(async () => {
  await db?.close()
  if (directory) await rm(directory, { recursive: true, force: true })
})

async function login(id: string) {
  const agent = request.agent(app)
  const { email, password } = (await demoAccounts(directory)).find(row => row.id === id)!
  const csrf = await agent.get(root + '/auth/csrf')
  const { body } = await agent.post(root + '/auth/login').set('Origin', origin)
    .set('X-CSRF-Token', csrf.body.csrfToken).send({ email, password }).expect(200)
  const headers = { Origin: origin, 'X-CSRF-Token': body.csrfToken }
  return {
    id: body.id,
    get: (path: string) => agent.get(root + path),
    post: (path: string, data: object) => agent.post(root + path).set(headers).send(data),
  }
}

async function offer(index = 0) {
  const gyms = await request(app).get(root + '/gyms').expect(200)
  const id = gyms.body.items[index].id
  const plans = (await request(app).get(root + '/gyms/' + id).expect(200)).body.plans
  return {
    id, queue: owner + id + '/memberships', path: '/gyms/' + id + '/memberships',
    body: { planId: plans[0].id, planRevision: plans[0].revision },
  }
}

const approve = { decision: 'approve' }
const receipt = () => ({ amountPaise: 120000, method: 'upi', paymentId: randomUUID() })

it('imports seven examples once, supports simultaneous gyms and trainer history, and limits owner data', async () => {
  await provisionDemo(db.models, directory)
  expect(await db.models.Membership.countDocuments()).toBe(7)
  const member = await login('member4')
  const trainer = await login('trainer1')
  const first = await member.get(mine + '?limit=1').expect(200)
  const next = await member.get(mine + '?limit=1&cursor=' + first.body.nextCursor).expect(200)
  expect(first.body.items[0]).toMatchObject({ gymName: 'Lime Yard', access: true })
  expect(next.body.items[0]).toMatchObject({ gymName: 'Summit Loop', access: true })
  expect(next.body.nextCursor).toBeNull()
  expect(first.text).not.toMatch(/memberName|userId|confirmedBy|decidedBy|demoId/)
  expect((await trainer.get(mine)).body.items[0].gymName).toBe('Summit Loop')
  const manager = await login('owner1')
  const gym = await offer()
  const list = await manager.get(gym.queue + '?status=requested').expect(200)
  expect(list.body.items).toHaveLength(1)
  expect(list.body.items[0]).toMatchObject({ memberName: 'Adil Ali', access: false })
  expect(list.text).not.toMatch(/email|fitness|userId|confirmedBy|password/)
  await manager.get(gym.queue + '?status=unknown').expect(422)
  await member.get(mine + '?userId=' + trainer.id).expect(422)
})

it('checks the actor, grant, gym, published plan and request shape on every operation', async () => {
  const a = await offer()
  const b = await offer(1)
  const admin = await login('admin1')
  const applicant = await login('member1')
  const manager = await login('owner1')
  const other = await login('owner2')
  const item = (await manager.get(a.queue + '?status=requested')).body.items[0]
  await request(app).get(root + mine).expect(401)
  await admin.get(mine).expect(403)
  await admin.post(a.path, a.body).expect(403)
  await manager.post(a.path, a.body).expect(403)
  await applicant.post(a.path, { ...a.body, userId: manager.id }).expect(422)
  await applicant.post(a.path, { ...a.body, planRevision: 9 }).expect(409)
  await applicant.post(a.path, b.body).expect(404)
  const unpublished = await db.models.Gym.findOne({ demoId: 'C' }).orFail()
  await applicant.post('/gyms/' + unpublished.id + '/memberships',
    { planId: unpublished.draft.plans[0]!.id, planRevision: 1 }).expect(404)
  await other.get(a.queue).expect(404)
  await other.post(b.queue + '/' + item.id + '/decision', approve).expect(404)
  await other.post(b.queue + '/' + item.id + '/payment', receipt()).expect(404)
  await applicant.post(a.queue + '/' + item.id + '/decision', approve).expect(404)
  await admin.post(a.queue + '/' + item.id + '/decision', approve).expect(403)
  await manager.post(a.queue + '/' + item.id + '/payment', receipt()).expect(409)
})

it('serializes overlapping requests and decisions, preserving rejected history', async () => {
  const member = await login('member6')
  const manager = await login('owner1')
  const gym = await offer()
  const send = () => member.post(gym.path, gym.body)
  const pair = await Promise.all([send(), send()])
  expect(pair.map(r => r.status).sort()).toEqual([201, 409])
  const row = pair.find(r => r.status === 201)!.body
  expect(row.access).toBe(false)
  const reject = () => manager.post(gym.queue + '/' + row.id + '/decision', { decision: 'reject' })
  expect((await Promise.all([reject(), reject()])).map(r => r.status).sort()).toEqual([200, 409])
  await send().expect(201)
  expect((await member.get(mine)).body.items.map((r: { status: string }) => r.status))
    .toEqual(['expired', 'rejected', 'requested'])
})

it('keeps the agreed price, confirms full payment once and expires exactly at the end instant', async () => {
  const gym = await offer()
  const manager = await login('owner1')
  const member = await login('member1')
  const row = (await member.post(gym.path, gym.body).expect(201)).body
  const path = gym.queue + '/' + row.id
  const due = await manager.post(path + '/decision', approve).expect(200)
  expect(due.body).toMatchObject({ status: 'awaitingPayment', access: false })
  await manager.post(path + '/decision', approve).expect(409)
  const payment = receipt()
  await db.models.Gym.updateOne({ _id: gym.id }, { $set: { 'published.plans.0.pricePaise': 140000 } })
  const pay = (data: object) => manager.post(path + '/payment', data)
  for (const fields of [{ amountPaise: 119999 }, { amountPaise: 140000 }, { amountPaise: 0 },
    { method: 'other' }, { paymentId: 'bad' }, { confirmedBy: manager.id }]) {
    await pay({ ...payment, ...fields }).expect(422)
  }
  const [one, two] = await Promise.all([pay(payment).expect(200), pay(payment).expect(200)])
  expect(two.body).toEqual(one.body)
  expect(one.body).toMatchObject({ access: true, status: 'active', payment, plan: { pricePaise: 120000 } })
  await pay({ ...payment, method: 'cash' }).expect(409)
  await pay(receipt()).expect(409)
  await member.post(gym.path, gym.body).expect(409)
  const timestamp = now.toISOString()
  const date = new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10)
  const workout = await member.post('/me/workouts', {
    performedAt: timestamp, exercises: [{ exerciseId: 'squat', sets: [{ reps: 11 }] }],
  }).expect(201)
  const weight = await member.post('/me/weights', { measuredAt: timestamp, kg: 67.4 }).expect(201)
  const meal = await member.post('/me/meals', {
    eatenAt: timestamp, foodId: '173944', category: 'Breakfast', quantity: 1, unit: 'serving',
  }).expect(201)
  const end = Date.parse(one.body.endsAt)
  expect(end - now.getTime()).toBe(30 * day)
  const previous = now
  try {
    now = new Date(end - 1)
    expect((await member.get(mine)).body.items[0].access).toBe(true)
    now = new Date(end)
    expect((await member.get(mine)).body.items[0]).toMatchObject({ access: false, status: 'expired' })
    expect((await manager.get(gym.queue + '?status=expired')).body.items.some((r: { id: string }) => r.id === row.id)).toBe(true)
    expect((await manager.get(gym.queue + '?status=active')).body.items).toHaveLength(0)
    await member.get('/me/profile').expect(200)
    expect((await member.get('/me/workouts').expect(200)).body.items).toContainEqual(workout.body)
    expect((await member.get('/me/weights').expect(200)).body.items).toContainEqual(weight.body)
    expect((await member.get('/me/nutrition?date=' + date).expect(200)).body.entries).toContainEqual(meal.body)
    const renewed = await member.post(gym.path, gym.body).expect(201)
    expect(renewed.body.plan.pricePaise).toBe(140000)
    expect((await pay(payment)).body).toMatchObject({ status: 'expired', access: false, endsAt: one.body.endsAt })
    await provisionDemo(db.models, directory)
    expect((await member.get(mine)).body.items).toHaveLength(2)
  } finally {
    now = previous
    await db.models.Gym.updateOne({ _id: gym.id }, { $set: { 'published.plans.0.pricePaise': 120000 } })
  }
})

it('activates a free trial on approval, blocks a repeat and permits paid renewal', async () => {
  const gym = await offer(1)
  const member = await login('member2')
  const manager = await login('owner2')
  const trial = { id: '123456789abcdef012345678', title: 'Try three days', revision: 2,
    durationValue: 3, durationUnit: 'days', pricePaise: 0 }
  await db.models.Gym.updateOne({ _id: gym.id }, { $push: { 'published.plans': trial } })
  const send = () => member.post(gym.path, { planId: trial.id, planRevision: 2 })
  const row = (await send().expect(201)).body
  const path = gym.queue + '/' + row.id
  const result = await manager.post(path + '/decision', approve).expect(200)
  expect(result.body).toMatchObject({ access: true, status: 'active' })
  expect(result.body.payment).toBeUndefined()
  await manager.post(path + '/payment', receipt()).expect(409)
  const previous = now
  try {
    now = new Date(now.getTime() + 3 * day)
    expect((await send().expect(409)).body.error.code).toBe('TRIAL_USED')
    await member.post(gym.path, gym.body).expect(201)
  } finally { now = previous }
})

it('clamps calendar months in India time and preserves wall time on leap days', () => {
  const month = (start: string, durationValue: number) =>
    term(new Date(start), { durationUnit: 'months', durationValue }).endsAt.toISOString()
  expect(month('2027-01-30T19:00:00Z', 1)).toBe('2027-02-27T19:00:00.000Z')
  expect(month('2028-01-31T10:00:00Z', 1)).toBe('2028-02-29T10:00:00.000Z')
  expect(month('2028-02-29T10:00:00Z', 12)).toBe('2029-02-28T10:00:00.000Z')
})

it('denies a revoked owner and prevents reuse of a receipt across different memberships', async () => {
  const gym = await offer()
  const manager = await login('owner1')
  const queued = await manager.get(gym.queue + '?status=awaitingPayment').expect(200)
  const due = queued.body.items.find((item: { memberName: string }) => item.memberName === 'Dia Kapoor')
  const paid = await db.models.Membership.findOne({ demoId: 'member4/A30' }).orFail()
  const path = gym.queue + '/' + due.id + '/payment'
  await manager.post(path, { ...receipt(), paymentId: paid.payment!.paymentId }).expect(409)
  const grant = { userId: manager.id, gymId: gym.id }
  await db.models.Grant.updateOne(grant, { active: false })
  try {
    await manager.get(gym.queue).expect(404)
    await manager.post(path, receipt()).expect(404)
  } finally {
    await db.models.Grant.updateOne(grant, { active: true })
  }
  const result = await manager.post(path, { ...receipt(), method: 'bankTransfer' }).expect(200)
  expect(result.body.payment.method).toBe('bankTransfer')
  await provisionDemo(db.models, directory)
  const persisted = await db.models.Membership.findById(due.id).orFail()
  expect(persisted.payment?.paymentId).toBe(result.body.payment.paymentId)
})

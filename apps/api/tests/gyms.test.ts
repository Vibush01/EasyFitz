import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { connectDatabase } from '../src/db/connection.js'
import { demoAccounts, provisionDemo } from '../src/db/demo.js'
import { createApi } from '../src/modules/identity/routes.js'

let db: Awaited<ReturnType<typeof connectDatabase>>
let app: ReturnType<typeof createApp>
let directory: string
const root = '/api/v1'
const owner = '/owner/gyms/'
const reviews = '/admin/reviews'
const origin = 'http://127.0.0.1:3001'
const draft = { name: 'Lake Fitness', area: 'Lake Road', description: 'Community fitness and group sessions.' }
const plan = { title: 'Trial', durationValue: 3, durationUnit: 'days', pricePaise: 0 }
const proof = { evidenceType: 'siteCheck', evidence: 'Fictional visit confirmed the entrance.' }

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'eft-gyms-'))
  db = await connectDatabase(undefined, directory)
  const { api } = createApi(db.models, 3001)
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
    id: body.id, gyms: body.gymIds as string[],
    get: (path: string) => agent.get(root + path),
    post: (path: string, data: object) => agent.post(root + path).set(headers).send(data),
    patch: (path: string, data: object) => agent.patch(root + path).set(headers).send(data),
  }
}

it('seeds four workspaces with independent owner grants and only two published listings', async () => {
  await provisionDemo(db.models, directory)
  expect(await db.models.Gym.countDocuments()).toBe(4)
  expect(await db.models.Grant.countDocuments()).toBe(4)
  const first = await login('owner1')
  const second = await login('owner2')
  const list = await second.get('/owner/gyms').expect(200)
  expect(list.body.items.map((row: { name: string }) => row.name)).toEqual(['Summit Loop', 'Cedar Steps'])
  await second.get('/owner/gyms?area=park').expect(422)
  const other = owner + first.gyms[0]
  await second.get(other).expect(404)
  await second.patch(other, { name: 'Other', revision: 1 }).expect(404)
  await second.post(other + '/plans', { ...plan, revision: 1 }).expect(404)
  await second.post(other + '/reviews', { ...proof, revision: 1 }).expect(404)
  const publicList = await request(app).get(root + '/gyms').expect(200)
  expect(publicList.body.items.map((row: { name: string }) => row.name)).toEqual(['Lime Yard', 'Summit Loop'])
  await request(app).get(root + '/gyms/' + list.body.items[1].id).expect(404)
  await request(app).get(root + reviews).expect(401)
  await first.get(reviews).expect(403)
  const admin = await login('admin1')
  await admin.post('/gyms', draft).expect(403)
  const pending = await admin.get(reviews + '?status=pending').expect(200)
  expect(pending.body.items).toHaveLength(1)
  expect(pending.text).not.toContain('DEMO-GYM')
  const path = reviews + '/' + pending.body.items[0].id
  await second.get(path).expect(403)
  const detail = await admin.get(path).expect(200)
  expect(detail.body.evidence).toBe('DEMO-GYM-C')
})

it('combines literal public filters before paging and includes the exact price ceiling', async () => {
  const search = (filters: object) => request(app).get(root + '/gyms').query(filters).expect(200)
  const first = await search({ area: 'PARK', limit: 1 })
  const id = first.body.items[0].id
  expect(first.body).toEqual({
    items: [{ id, name: 'Lime Yard', area: 'North Park', startingPricePaise: 120000 }], nextCursor: id,
  })
  const next = await search({ area: 'park', cursor: id, limit: 1 })
  expect(next.body.items[0].name).toBe('Summit Loop')
  expect(next.body.nextCursor).toBeNull()
  const match = await search({ name: '  mit   loo ', area: 'south', maxPricePaise: 150000, limit: 1 })
  expect(match.body).toEqual(next.body)
  for (const filters of [{ area: 'South', maxPricePaise: 149999 }, { maxPricePaise: 0 },
    { name: 'summit', area: 'north' }, { name: '.*' }, { area: '[Park]' }, { name: 'Cedar' }, { area: 'West' }]) {
    expect((await search(filters)).body).toEqual({ items: [], nextCursor: null })
  }
})

it('rejects ambiguous, malformed and unsupported discovery filters', async () => {
  for (const query of ['name=', 'area=%20', 'name=%00', 'name=a&name=b', 'area=' + 'a'.repeat(81),
    'maxPricePaise=', 'maxPricePaise=1.5', 'maxPricePaise=-1', 'maxPricePaise=100000001',
    'maxPricePaise=0x10', 'maxPricePaise=0&maxPricePaise=5', 'status=draft', 'radiusKm=5']) {
    await request(app).get(root + '/gyms?' + query).expect(422)
  }
})

it('creates a private gym, validates plans and freezes the exact submission until a decision', async () => {
  const member = await login('member1')
  await member.post('/gyms', { ...draft, status: 'approved' }).expect(422)
  const created = await member.post('/gyms', draft).expect(201)
  const id = created.body.id
  const path = owner + id
  await member.get('/auth/workspaces/owner').expect(200)
  await member.post(path + '/reviews', { ...proof, revision: 1 }).expect(409)
  await member.post(path + '/plans', { ...plan, revision: 1, pricePaise: 1.5 }).expect(422)
  await member.post(path + '/plans', { ...plan, revision: 1 }).expect(201)
  await member.post(path + '/plans', { ...plan, revision: 1 }).expect(409)
  await member.post(path + '/reviews', { revision: 2, evidenceType: 'reference', evidence: 'invalid' }).expect(422)
  const sent = await member.post(path + '/reviews', { ...proof, revision: 2 }).expect(201)
  await member.patch(path, { revision: 2, area: 'East' }).expect(409)
  await member.post(path + '/plans', { ...plan, revision: 2 }).expect(409)
  await member.post(path + '/reviews', { ...proof, revision: 2 }).expect(409)
  await member.get('/gyms/' + id).expect(404)
  const decision = reviews + '/' + sent.body.id + '/decision'
  await member.post(decision, { revision: 2, decision: 'approve' }).expect(403)
  const admin = await login('admin1')
  await admin.post(decision, { decision: 'reject', revision: 2 }).expect(422)
  await admin.post(decision, { decision: 'approve', revision: 1 }).expect(409)
  await admin.post(decision, { decision: 'reject', revision: 2, reason: 'Check area' }).expect(200)
  await member.get('/gyms/' + id).expect(404)
  const rejected = await member.get(path).expect(200)
  expect(rejected.body.reason).toBe('Check area')
  expect(rejected.text).not.toContain(proof.evidence)
  const edited = await member.patch(path, { area: 'East', revision: rejected.body.revision }).expect(200)
  const revision = edited.body.revision
  const resent = await member.post(path + '/reviews', { revision, ...proof }).expect(201)
  const latest = reviews + '/' + resent.body.id + '/decision'
  await admin.post(latest, { decision: 'approve', revision }).expect(200)
  await admin.post(latest, { decision: 'approve', revision }).expect(409)
  const published = await member.get('/gyms/' + id).expect(200)
  expect(published.body.area).toBe('East')
  expect(published.body.plans[0]).toMatchObject(plan)
  expect(Object.keys(published.body).sort()).toEqual(['area', 'description', 'id', 'name', 'plans', 'revision'])
  await member.patch(path, { revision, area: 'New private area' }).expect(200)
  await member.get('/gyms/' + id).expect(200, published.body)
  const visible = await member.get('/gyms?area=east&maxPricePaise=0').expect(200)
  expect(visible.body.items).toEqual([{ id, name: draft.name, area: 'East', startingPricePaise: 0 }])
  await member.get('/gyms?area=private').expect(200, { items: [], nextCursor: null })
  const original = await admin.get(reviews + '/' + sent.body.id).expect(200)
  expect(original.body.snapshot.area).toBe(draft.area)
  await db.models.Grant.updateOne({ gymId: id }, { active: false })
  await member.get(path).expect(404)
  await member.get('/auth/workspaces/owner').expect(403)
})

it('denies a reviewer with a stake in the gym and commits exactly one competing decision', async () => {
  const manager = await login('owner3')
  const id = manager.gyms[0]
  const sent = await manager.post(owner + id + '/reviews', { revision: 1, ...proof }).expect(201)
  const url = reviews + '/' + sent.body.id + '/decision'
  const a = await login('admin1')
  const b = await login('admin2')
  const grant = await db.models.Grant.create({ gymId: id, userId: a.id, active: true })
  const approve = { decision: 'approve', revision: 1 }
  await a.post(url, approve).expect(403)
  await db.models.Grant.updateOne({ _id: grant._id }, { active: false })
  const outcomes = await Promise.all([a.post(url, approve), b.post(url, { decision: 'reject', revision: 1, reason: 'Review again' })])
  expect(outcomes.map(result => result.status).sort()).toEqual([200, 409])
  const accepted = outcomes[0].status === 200
  await manager.get('/gyms/' + id).expect(accepted ? 200 : 404)
  const original = await db.models.Review.findById(sent.body.id).orFail()
  expect(String(original.reviewerId)).toBe(accepted ? a.id : b.id)
  await provisionDemo(db.models, directory)
  expect((await manager.get(owner + id)).body.status).toBe(accepted ? 'approved' : 'rejected')
})

it('keeps one private gym and one grant when creation is retried concurrently', async () => {
  const member = await login('member2')
  const key = randomUUID()
  const create = () => member.post('/gyms', draft).set('Idempotency-Key', key)
  const responses = await Promise.all([create(), create()])
  expect(responses.map(r => r.status).sort()).toEqual([200, 201])
  expect(responses[0].body.id).toEqual(responses[1].body.id)
  expect(await db.models.Grant.countDocuments({ userId: member.id })).toBe(1)
  await member.post('/gyms', { ...draft, name: 'Another gym' }).set('Idempotency-Key', key).expect(409)
})

it('matches the cheapest approved plan and ignores a cheaper private addition', async () => {
  const manager = await login('owner1')
  const id = manager.gyms[0]
  const path = owner + id
  const query = '/gyms?name=lime&maxPricePaise=49999'
  const hidden = { items: [], nextCursor: null }
  await manager.post(path + '/plans', { ...plan, pricePaise: 49999, revision: 1 }).expect(201)
  await manager.get(query).expect(200, hidden)
  const sent = await manager.post(path + '/reviews', { revision: 2, ...proof }).expect(201)
  await manager.get(query).expect(200, hidden)
  const admin = await login('admin2')
  await admin.post(reviews + '/' + sent.body.id + '/decision', { revision: 2, decision: 'approve' }).expect(200)
  await manager.get(query).expect(200, {
    items: [{ id, name: 'Lime Yard', area: 'North Park', startingPricePaise: 49999 }], nextCursor: null,
  })
  const details = await manager.get('/gyms/' + id).expect(200)
  expect(details.body.plans.map((p: { pricePaise: number }) => p.pricePaise)).toEqual([120000, 49999])
})

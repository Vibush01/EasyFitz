import { portion, total } from '@easyfittrack/profiles/nutrition'
import { foods } from '../src/modules/nutrition/foods.js'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { connectDatabase } from '../src/db/connection.js'
import { demoAccounts } from '../src/db/demo.js'
import { createApi } from '../src/modules/identity/routes.js'

let db: Awaited<ReturnType<typeof connectDatabase>>
let app: ReturnType<typeof createApp>
let directory: string
const root = '/api/v1'
const origin = 'http://127.0.0.1:3001'
const now = new Date('2026-12-13T10:00:00Z')
const day = '/me/nutrition?date=2026-12-13'

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'eft-nutrition-'))
  db = await connectDatabase(undefined, directory)
  const { api } = createApi(db.models, 3001, false, () => now)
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
    id: body.id, agent,
    get: (path: string) => agent.get(root + path),
    put: (data: object) => agent.put(root + "/me/nutrition/targets").set(headers).send(data),
    post: (path: string, data: object) => agent.post(root + path).set(headers).send(data),
  }
}

const meal = { foodId: '173944', category: 'Breakfast', quantity: 1, unit: 'serving', eatenAt: '2026-12-12T18:30:00Z' }
const weight = { measuredAt: meal.eatenAt, kg: 64.3 }
const targets = { calories: 2050, protein: 101.5, carbs: 260, fat: 0 }

it('uses traceable servings, keeps units distinct and propagates unknowns before rounding', async () => {
  const user = await login('member1')
  const response = await user.get('/foods?q=BaNaNa').expect(200)
  expect(response.body.items).toEqual([expect.objectContaining({
    id: meal.foodId, source: expect.stringContaining('USDA'), servingGrams: 118, units: ['g', 'kg', 'serving'],
  })])
  const banana = foods.find(food => food.id === meal.foodId)!
  expect(portion(banana, 1, 'serving')).toEqual(portion(banana, 0.118, 'kg'))
  expect(portion(banana, 100, 'mL')).toBeNull()
  const milk = foods.find(food => food.id === '171265')!
  expect(portion(milk, 0.1, 'L')).toEqual(portion(milk, 100, 'mL'))
  expect(portion(milk, 29.57353, 'mL')!.calories).toBeCloseTo(61 * 0.305)
  const values = portion({ ...banana, per100g: { ...banana.per100g, fat: null } }, 1, 'g')!
  expect(total([{ values }, { values }])).toMatchObject({ calories: 1.78, fat: null })
})

it('keeps day totals on either side of midnight IST and replaces manual targets', async () => {
  const user = await login('trainer2')
  await user.put(targets).expect(200, targets)
  await user.put({ ...targets, fat: 60 }).expect(200)
  await user.post('/me/meals', { ...meal, eatenAt: '2026-12-12T18:29:59.999Z', quantity: 100, unit: 'g' }).expect(201)
  const key = randomUUID()
  const save = (quantity: number) => user.post('/me/meals', { ...meal, quantity }).set('Idempotency-Key', key)
  const saved = await save(1).expect(201)
  await save(1).expect(200, saved.body)
  await save(2).expect(409)
  expect(saved.body.food.url).toContain(meal.foodId)
  const today = await user.get(day).expect(200)
  expect(today.body.entries).toEqual([saved.body])
  expect(today.body.totals.calories).toBeCloseTo(105.02)
  expect(today.body.targets).toEqual({ ...targets, fat: 60 })
  expect((await user.get('/me/nutrition?date=2026-12-12')).body.totals.calories).toBe(89)
})

it('rejects unsupported units, altered snapshots, missing targets and invalid dates', async () => {
  const user = await login('member2')
  for (const fields of [{ unit: 'mL' }, { quantity: 0 }, { foodId: 'unknown' }, { values: {} },
    { category: '' }, { eatenAt: '2026-12-15T01:00:00Z' }, { eatenAt: '2026-12-11T12:12' }]) {
    await user.post('/me/meals', { ...meal, ...fields }).expect(422)
  }
  for (const fields of [{ fat: -1 }, { carbs: null }, { protein: undefined }, { userId: user.id }]) {
    await user.put({ ...targets, ...fields }).expect(422)
  }
  await user.get('/me/nutrition?date=2026-02-29').expect(422)
  await user.post('/me/weights', { ...weight, kg: 0 }).expect(422)
  await user.post('/me/weights', { ...weight, measuredAt: '2026-12-14T00:00:00Z' }).expect(422)
})

it('orders by measurement time and pages ties without duplicating retried saves', async () => {
  const user = await login('member4')
  const key = randomUUID()
  const save = (kg: number) => user.post('/me/weights', { ...weight, kg }).set('Idempotency-Key', key)
  const saved = await save(62).expect(201)
  await save(62).expect(200, saved.body)
  await save(60).expect(409)
  await user.post('/me/weights', weight).expect(201)
  await user.post('/me/weights', { ...weight, kg: 66, measuredAt: '2026-12-10T12:00:00Z' }).expect(201)
  const first = await user.get('/me/weights?limit=1').expect(200)
  expect(first.body.items[0].kg).toBe(weight.kg)
  const second = await user.get('/me/weights?cursor=' + first.body.nextCursor).expect(200)
  expect(second.body.items.map((row: { kg: number }) => row.kg)).toEqual([62, 66])
  expect(second.body.nextCursor).toBeNull()
})

it('keeps meals, targets and weights private across accounts, roles and stale tabs', async () => {
  const user = await login('member5')
  const other = await login('trainer1')
  const admin = await login('admin1')
  await user.put(targets).expect(200)
  await user.post('/me/meals', meal).expect(201)
  const saved = await user.post('/me/weights', weight).expect(201)
  for (const path of [day, '/me/weights', '/foods']) {
    await request(app).get(root + path).expect(401)
    await admin.get(path).expect(403)
    await other.get(path).set('X-CSRF-Token', 'old').expect(403)
  }
  await other.get(day + '&userId=' + user.id).expect(422)
  await other.get('/me/weights?cursor=' + saved.body.id).expect(422)
  await other.post('/me/weights', { ...weight, userId: user.id }).expect(422)
  await other.get('/me/weights').expect(200, { items: [], nextCursor: null })
  await other.get(day).expect(200, { entries: [], targets: null, totals: { calories: 0, protein: 0, carbs: 0, fat: 0 } })
  await admin.post('/me/meals', meal).expect(403)
  await admin.put(targets).expect(403)
})

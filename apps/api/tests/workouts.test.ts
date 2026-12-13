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
const mine = '/me/workouts'

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'eft-workouts-'))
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
    post: (path: string, data: object) => agent.post(root + path).set(headers).send(data),
  }
}

const performedAt = '2026-12-13T12:30:00+05:30'
const session = {
  performedAt, exercises: [
    { exerciseId: 'squat', sets: [{ reps: 10 }, { reps: 8, kg: 12.5 }] },
    { exerciseId: 'plank', sets: [{ seconds: 45 }] },
  ],
}

it('searches the signed-in catalogue literally and pages without repeating entries', async () => {
  await request(app).get(root + '/exercises').expect(401)
  const member = await login('member1')
  const first = await member.get('/exercises?q=PRESS&limit=1').expect(200)
  expect(first.body.items[0]).toMatchObject({ id: 'bench-press', tracking: 'reps' })
  const second = await member.get('/exercises?q=press&limit=1&cursor=' + first.body.nextCursor).expect(200)
  expect(second.body.items[0].id).toBe('overhead-press')
  expect(second.body.nextCursor).toBeNull()
  await member.get('/exercises?q=.*').expect(200, { items: [], nextCursor: null })
  await member.get('/exercises?cursor=missing').expect(422)
  await member.get('/exercises?limit=51').expect(422)
})

it('accepts mixed set types without a membership and protects account-scoped retries', async () => {
  const first = await login('member1')
  const key = randomUUID()
  const send = () => first.post(mine, session).set('Idempotency-Key', key)
  const [left, right] = await Promise.all([send(), send()])
  expect([left.status, right.status].sort()).toEqual([200, 201])
  expect(left.body).toEqual(right.body)
  expect(left.body).toEqual({
    id: expect.any(String), performedAt: '2026-12-13T07:00:00.000Z',
    exercises: [
      { id: 'squat', name: 'Squat', tracking: 'reps', sets: [{ reps: 10 }, { reps: 8, kg: 12.5 }] },
      { id: 'plank', name: 'Plank', tracking: 'duration', sets: [{ seconds: 45 }] },
    ],
  })
  await first.post(mine, { ...session, performedAt: '2026-12-11T09:00:00Z' }).set('Idempotency-Key', key).expect(409)
  await first.get(mine).expect(200, { items: [left.body], nextCursor: null })
  const trainer = await login('trainer2')
  await trainer.post(mine, session).set('Idempotency-Key', key).expect(201)
  await trainer.get('/auth/workspaces/member').expect(200)
  expect((await trainer.get(mine)).body.items[0].id).not.toBe(left.body.id)
  await trainer.get('/auth/workspaces/trainer').expect(200)
  expect((await trainer.get(mine)).body.items).toHaveLength(1)
})

it('keeps history private from members, trainers, gym owners and reviewers, even with a known cursor', async () => {
  const member = await login('member4')
  const saved = await member.post(mine, session).expect(201)
  await request(app).get(root + mine).expect(401)
  await member.agent.post(root + mine).send(session).expect(403)
  await member.get(mine).set('X-CSRF-Token', 'stale').expect(403)
  for (const id of ['member3', 'trainer1', 'owner1']) {
    const other = await login(id)
    await other.get(mine).expect(200, { items: [], nextCursor: null })
    await other.get(mine + '?userId=' + member.id).expect(422)
    await other.get(mine + '?cursor=' + saved.body.id).expect(422)
    await other.post(mine, { ...session, userId: member.id }).expect(422)
  }
  const admin = await login('admin1')
  await admin.get(mine).expect(403)
  await admin.get('/exercises').expect(403)
  await admin.post(mine, session).expect(403)
})

it('rejects unsupported exercises, mismatched measurements, unbounded sets and invalid dates', async () => {
  const account = await login('member2')
  for (const entry of [
    { exerciseId: 'plank', sets: [{ reps: 1 }] },
    { exerciseId: 'plank', sets: [{ seconds: 0 }] },
    { exerciseId: 'fake', sets: [{ reps: 5 }] },
    { exerciseId: 'squat', name: 'fake', sets: [{ reps: 5 }] },
    ...[[], [{ reps: 0 }], [{ reps: 1.2 }], [{ reps: 2, kg: -1 }], [{ reps: 3, seconds: 5 }],
      [{ seconds: 10 }], Array(21).fill({ reps: 2 })].map(sets => ({ exerciseId: 'squat', sets })),
  ]) await account.post(mine, { performedAt, exercises: [entry] }).expect(422)
  for (const date of ['2026-02-30T00:00:00Z', '2026-12-13T10:01:00Z', '2026-01-01']) {
    await account.post(mine, { ...session, performedAt: date }).expect(422)
  }
  await account.post(mine, { performedAt, exercises: [] }).expect(422)
  await account.post(mine, { performedAt, exercises: [...session.exercises, ...session.exercises] }).expect(422)
  await account.post(mine, session).set('Idempotency-Key', 'wrong').expect(422)
  await account.get(mine).expect(200, { items: [], nextCursor: null })
})

it('sorts backdated sessions by workout time with stable pages for ties after membership expiry', async () => {
  const account = await login('member5')
  const early = await account.post(mine, session).expect(201)
  const late = await account.post(mine, session).expect(201)
  const old = await account.post(mine, { ...session, performedAt: '2026-12-10T10:00:00Z' }).expect(201)
  const page = await account.get(mine + '?limit=2').expect('Cache-Control', 'no-store').expect(200)
  expect(page.body).toEqual({ items: [late.body, early.body], nextCursor: early.body.id })
  await account.get(mine + '?cursor=' + page.body.nextCursor).expect(200, { items: [old.body], nextCursor: null })
})
